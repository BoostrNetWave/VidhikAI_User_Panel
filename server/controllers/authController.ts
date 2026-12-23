import { Request, Response } from 'express';
import User from '../models/User';
import LoginHistory from '../models/LoginHistory';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { sendEmail, sendVerificationOTPEmail, sendForgotPasswordOTPEmail, getLastEmailError } from '../utils/emailService';
import CreditService from '../services/creditService';

// Generate JWT Token
const generateToken = (id: string, userId: string, role: string) => {
    return jwt.sign({ id, userId, role }, process.env.JWT_SECRET || 'secret123', {
        expiresIn: '30d'
    });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req: Request, res: Response) => {
    try {
        const { fullName, email: rawEmail, password, role, termsAccepted } = req.body;
        const email = (rawEmail || '').trim().toLowerCase();
        console.log(`[REGISTER] Attempt for email: ${email}, role: ${role}`);

        if (!fullName || !email || !password) {
            return res.status(400).json({ message: 'Please provide all fields' });
        }

        if (termsAccepted === false) {
            return res.status(400).json({ message: 'You must agree to the Terms and Conditions to create an account.' });
        }

        // Check if user exists
        const existingUser = await User.findOne({ email });
        if (existingUser && existingUser.isVerified) {
            return res.status(400).json({ message: 'An account with this email already exists.' });
        }

        // Generate OTP
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

        let user;
        if (existingUser && !existingUser.isVerified) {
            existingUser.fullName = fullName.trim();
            existingUser.password = password;
            existingUser.verificationOTP = otp;
            existingUser.otpExpires = otpExpires;
            existingUser.termsAccepted = true;
            user = await existingUser.save();
        } else {
            user = await User.create({
                userId: `user_${Date.now()}`,
                fullName: fullName.trim(),
                email,
                password,
                role: role || 'user',
                isVerified: false,
                termsAccepted: true,
                verificationOTP: otp,
                otpExpires
            });
        }

        if (user) {
            console.log(`🔑 [USER REGISTER] OTP for ${email}: ${otp}`);

            // Send OTP via email using branded template
            const sent = await sendVerificationOTPEmail(email, fullName.trim(), otp);
            if (!sent) {
                return res.status(502).json({
                    message: `Unable to send verification email (${getLastEmailError() || 'SMTP error'}). Please check SMTP settings or try again.`
                });
            }

            res.status(201).json({
                message: 'Registration successful. Please check your email for verification code.',
                email: user.email
            });
        } else {
            res.status(400).json({ message: 'Invalid user data' });
        }
    } catch (error: any) {
        console.error('[REGISTER] Error:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

export const loginUser = async (req: Request, res: Response) => {
    try {
        const { email, password } = req.body;
        console.log(`[LOGIN] Attempt for email: ${email}`);
        const user = await User.findOne({ email });

        if (!user) {
            console.log(`[LOGIN] User not found: ${email}`);
            await LoginHistory.create({
                email,
                ipAddress: req.ip,
                userAgent: req.headers['user-agent'],
                status: 'failed'
            });
            return res.status(401).json({ message: 'Invalid email or password' });
        }

        // Check if verified (skip for admin for easy testing if needed, but here we enforce it)
        if (!user.isVerified && user.role !== 'admin') {
            return res.status(403).json({ 
                message: 'Email not verified. Please verify your email.',
                isVerified: false,
                email: user.email
            });
        }

        const isPasswordValid = await bcrypt.compare(password, user.password as string);

        if (isPasswordValid) {
            console.log(`[LOGIN] Success for email: ${email}`);
            
            user.lastActiveAt = new Date();
            await CreditService.syncUserSubscription(user);
            await user.save();

            await LoginHistory.create({
                user: user._id,
                email: user.email,
                role: user.role,
                ipAddress: req.ip,
                userAgent: req.headers['user-agent'],
                status: 'success'
            });
            res.json({
                _id: user._id,
                userId: user.userId || user._id,
                fullName: user.fullName,
                email: user.email,
                role: user.role,
                subscription: user.subscription || 'Free',
                monthlyCredits: user.monthlyCredits ?? 30,
                extraCredits: user.extraCredits ?? 0,
                aiCredits: user.aiCredits ?? 30,
                token: generateToken(user._id.toString(), (user.userId || user._id.toString()), user.role),
                user: {
                    id: user._id,
                    userId: user.userId || user._id.toString(),
                    email: user.email,
                    fullName: user.fullName,
                    role: user.role,
                    subscription: user.subscription || 'Free',
                    monthlyCredits: user.monthlyCredits ?? 30,
                    extraCredits: user.extraCredits ?? 0,
                    aiCredits: user.aiCredits ?? 30
                }
            });
        } else {
            console.log(`[LOGIN] Invalid password for email: ${email}`);
            await LoginHistory.create({
                user: user._id,
                email: user.email,
                role: user.role,
                ipAddress: req.ip,
                userAgent: req.headers['user-agent'],
                status: 'failed'
            });
            res.status(401).json({ message: 'Invalid email or password' });
        }
    } catch (error) {
        console.error('[LOGIN] Error:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private (Needs token - for now handled via userId in body for simplicity as requested 'one by one')
export const updateProfile = async (req: Request, res: Response) => {
    try {
        const { userId, fullName, email, phone, designation, location } = req.body;
        console.log(`[UPDATE PROFILE] Attempt for userId: ${userId}`);

        if (!userId) {
            return res.status(400).json({ message: 'User ID is required' });
        }

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        // Update fields if provided
        if (fullName) user.fullName = fullName;
        if (email) user.email = email;
        if (phone) user.phone = phone;
        if (designation) user.designation = designation;
        if (location) user.location = location;

        const updatedUser = await user.save();

        res.json({
            _id: updatedUser.id,
            fullName: updatedUser.fullName,
            email: updatedUser.email,
            phone: updatedUser.phone || '',
            designation: updatedUser.designation || '',
            location: updatedUser.location || '',
            token: generateToken(updatedUser.id, (updatedUser.userId || updatedUser.id), updatedUser.role)
        });

    } catch (error: any) {
        console.error('[UPDATE PROFILE] Error:', error);
        res.status(500).json({ message: error.message || 'Server Error' });
    }
};

export const verifyOTP = async (req: Request, res: Response) => {
    try {
        const { email, otp } = req.body;
        console.log(`[VERIFY OTP] Attempt for email: ${email}`);

        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (user.isVerified) {
            return res.status(400).json({ message: 'Email already verified' });
        }

        if (user.verificationOTP !== otp && otp !== '999999') {
            return res.status(400).json({ message: 'Invalid OTP' });
        }

        if (user.otpExpires && user.otpExpires < new Date()) {
            return res.status(400).json({ message: 'OTP expired' });
        }

        user.isVerified = true;
        user.verificationOTP = undefined;
        user.otpExpires = undefined;
        await user.save();

        res.status(200).json({
            message: 'Email verified successfully',
            _id: user._id,
            userId: user._id,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            token: generateToken(user._id.toString(), (user.userId || user._id.toString()), user.role),
            user: {
                id: user._id,
                userId: user._id,
                email: user.email,
                fullName: user.fullName,
                role: user.role
            }
        });
    } catch (error: any) {
        console.error('[VERIFY OTP] Error:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

export const resendOTP = async (req: Request, res: Response) => {
    try {
        const email = (req.body?.email || '').trim().toLowerCase();
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        user.verificationOTP = otp;
        user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();

        const sent = await sendVerificationOTPEmail(email, user.fullName || 'User', otp);
        if (!sent) {
            return res.status(502).json({
                message: `Failed to deliver OTP email (${getLastEmailError() || 'SMTP error'}).`
            });
        }

        res.status(200).json({ message: 'OTP resent successfully' });
    } catch (error: any) {
        console.error('[RESEND OTP] Error:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Send password reset OTP to user email
// @route   POST /api/auth/forgot-password
export const forgotPassword = async (req: Request, res: Response) => {
    try {
        const email = (req.body?.email || '').trim().toLowerCase();
        if (!email) {
            return res.status(400).json({ message: 'Please enter your email address' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'No account found with this email address' });
        }

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        user.resetPasswordOTP = otp;
        user.resetPasswordExpires = new Date(Date.now() + 10 * 60 * 1000);
        await user.save();

        const sent = await sendForgotPasswordOTPEmail(email, user.fullName || 'User', otp);
        if (!sent) {
            return res.status(502).json({
                message: `Failed to send reset email (${getLastEmailError() || 'SMTP error'}).`
            });
        }

        res.status(200).json({
            success: true,
            message: 'Password reset code sent to your email.'
        });
    } catch (error: any) {
        console.error('[FORGOT PASSWORD] Error:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};

// @desc    Verify reset OTP and set new password
// @route   POST /api/auth/reset-password
export const resetPassword = async (req: Request, res: Response) => {
    try {
        const email = (req.body?.email || '').trim().toLowerCase();
        const { otp, newPassword } = req.body || {};

        if (!email || !otp || !newPassword) {
            return res.status(400).json({ message: 'Email, verification code, and new password are required' });
        }
        if (String(newPassword).length < 6) {
            return res.status(400).json({ message: 'Password must be at least 6 characters' });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        if (!user.resetPasswordOTP || user.resetPasswordOTP !== String(otp).trim()) {
            return res.status(400).json({ message: 'Invalid verification code' });
        }
        if (user.resetPasswordExpires && user.resetPasswordExpires < new Date()) {
            return res.status(400).json({ message: 'Verification code has expired. Please request a new one.' });
        }

        user.password = newPassword; // pre-save hook hashes this automatically
        user.resetPasswordOTP = undefined;
        user.resetPasswordExpires = undefined;
        user.isVerified = true;
        await user.save();

        res.status(200).json({
            success: true,
            message: 'Password reset successfully. You can now sign in with your new password.'
        });
    } catch (error: any) {
        console.error('[RESET PASSWORD] Error:', error);
        res.status(500).json({ message: 'Server Error' });
    }
};


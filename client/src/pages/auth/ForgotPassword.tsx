import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"
import { authService } from "@/services/authService"
import { Mail, Lock, KeyRound, Eye, EyeOff, Loader2, ArrowLeft, CheckCircle2, ShieldCheck } from "lucide-react"
import logo from "@/assets/logo.png"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export default function ForgotPassword() {
    const [step, setStep] = useState<'email' | 'reset'>('email')
    const [email, setEmail] = useState('')
    const [otp, setOtp] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showPassword, setShowPassword] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [isResending, setIsResending] = useState(false)
    const navigate = useNavigate()

    const handleSendOtp = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!email.trim() || !email.includes('@')) {
            toast.error("Please enter a valid email address")
            return
        }
        setIsLoading(true)
        try {
            const res = await authService.forgotPassword({ email: email.trim() })
            toast.success(res.message || "Reset code sent to your email")
            setStep('reset')
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to send reset code. Please check your email or SMTP settings.")
        } finally {
            setIsLoading(false)
        }
    }

    const handleResendOtp = async () => {
        setIsResending(true)
        try {
            const res = await authService.forgotPassword({ email: email.trim() })
            toast.success(res.message || "Reset code resent to your email")
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to resend reset code")
        } finally {
            setIsResending(false)
        }
    }

    const handleResetPassword = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!otp.trim() || otp.trim().length !== 6) {
            toast.error("Please enter the 6-digit verification code")
            return
        }
        if (newPassword.length < 6) {
            toast.error("Password must be at least 6 characters")
            return
        }
        if (newPassword !== confirmPassword) {
            toast.error("Passwords do not match")
            return
        }

        setIsLoading(true)
        try {
            const res = await authService.resetPassword({
                email: email.trim(),
                otp: otp.trim(),
                newPassword
            })
            toast.success(res.message || "Password reset successful! You can now sign in.")
            navigate('/login', { replace: true })
        } catch (error: any) {
            toast.error(error.response?.data?.message || "Failed to reset password. Check your OTP and try again.")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="flex min-h-screen w-full font-sans bg-zinc-50">
            {/* Left - Branding Panel */}
            <div className="hidden lg:flex lg:w-5/12 bg-zinc-950 relative overflow-hidden items-center justify-center p-12 select-none border-r border-zinc-800/80">
                <div className="absolute top-0 left-0 right-0 h-[500px] bg-gradient-to-b from-zinc-800/20 to-transparent blur-3xl pointer-events-none" />
                <div className="absolute -bottom-40 -left-40 w-[400px] h-[400px] rounded-full bg-zinc-800/30 blur-[100px] pointer-events-none" />
                <div
                    className="absolute inset-0 opacity-[0.03] pointer-events-none"
                    style={{
                        backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
                        backgroundSize: '24px 24px'
                    }}
                />
                <div className="relative z-10 text-white max-w-md">
                    <Link to="/" className="inline-flex items-center mb-10 transition-transform duration-300 hover:scale-105 bg-white px-4 py-2 rounded-2xl shadow-sm border border-white/20">
                        <img src={logo} alt="Vidhik AI" className="h-8 w-auto object-contain" />
                    </Link>
                    <h2 className="font-display text-4xl font-extrabold mb-6 leading-tight">
                        Secure Account Recovery
                    </h2>
                    <p className="text-slate-300/85 text-sm leading-relaxed mb-8">
                        Reset your Vidhik AI password safely using a 6-digit one-time verification code sent directly to your registered email address.
                    </p>
                    <div className="bg-zinc-900/50 border border-white/10 rounded-2xl p-5 flex items-start gap-3">
                        <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-semibold text-white">Protected by Time-Limited OTP</p>
                            <p className="text-xs text-slate-400 mt-1">Verification codes expire in 15 minutes and can only be used once.</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Right - Form Container */}
            <div className="flex-1 flex items-center justify-center p-6 sm:p-12 md:p-16 bg-zinc-50 relative overflow-hidden">
                <div className="w-full max-w-md relative z-10">
                    <div className="text-center mb-8 lg:hidden">
                        <Link to="/" className="inline-flex items-center">
                            <img src={logo} alt="Vidhik AI" className="h-9 w-auto object-contain" />
                        </Link>
                    </div>

                    <div className="bg-white border border-zinc-200 shadow-sm rounded-3xl p-8 sm:p-10 w-full">
                        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-500 hover:text-zinc-900 transition-colors mb-6">
                            <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
                        </Link>

                        <div className="mb-7">
                            <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900 font-display">
                                {step === 'email' ? 'Forgot Password?' : 'Reset Your Password'}
                            </h2>
                            <p className="mt-2 text-sm text-slate-500">
                                {step === 'email'
                                    ? 'Enter your registered email address and we will send you a 6-digit reset code.'
                                    : `Enter the 6-digit code sent to ${email} and choose a new password.`}
                            </p>
                        </div>

                        {step === 'email' ? (
                            <form onSubmit={handleSendOtp} className="space-y-5">
                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Email Address</Label>
                                    <div className="relative">
                                        <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                        <Input
                                            type="email"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="name@company.com"
                                            autoComplete="email"
                                            className="pl-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 focus:ring-zinc-900/10 rounded-lg"
                                            required
                                        />
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-semibold h-11 rounded-lg flex items-center justify-center transition-all"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Sending Reset Code...
                                        </>
                                    ) : (
                                        <span>Send Reset Code</span>
                                    )}
                                </Button>
                            </form>
                        ) : (
                            <form onSubmit={handleResetPassword} className="space-y-4">
                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between">
                                        <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">6-Digit OTP</Label>
                                        <button
                                            type="button"
                                            onClick={handleResendOtp}
                                            disabled={isResending}
                                            className="text-xs font-semibold text-zinc-900 hover:underline disabled:opacity-50"
                                        >
                                            {isResending ? 'Resending...' : 'Resend Code'}
                                        </button>
                                    </div>
                                    <div className="relative">
                                        <KeyRound className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                        <Input
                                            type="text"
                                            maxLength={6}
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                                            placeholder="123456"
                                            className="pl-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 rounded-lg tracking-[0.3em] font-mono font-bold"
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">New Password</Label>
                                    <div className="relative">
                                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                        <Input
                                            type={showPassword ? "text" : "password"}
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="Minimum 6 characters"
                                            className="pl-10 pr-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 rounded-lg"
                                            required
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                                        >
                                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-1.5">
                                    <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">Confirm New Password</Label>
                                    <div className="relative">
                                        <CheckCircle2 className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                        <Input
                                            type={showPassword ? "text" : "password"}
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="Re-enter password"
                                            className="pl-10 h-11 bg-zinc-50 border-zinc-200 focus:border-zinc-900 rounded-lg"
                                            required
                                        />
                                    </div>
                                </div>

                                <Button
                                    type="submit"
                                    disabled={isLoading}
                                    className="w-full bg-zinc-900 hover:bg-zinc-800 text-white font-semibold h-11 rounded-lg flex items-center justify-center transition-all mt-2"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Resetting Password...
                                        </>
                                    ) : (
                                        <span>Update Password</span>
                                    )}
                                </Button>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </div>
    )
}

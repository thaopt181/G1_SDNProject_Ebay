// src/pages/ForgotPasswordPage.jsx
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BsEye, BsEyeSlash, BsArrowLeft, BsCheckCircleFill } from 'react-icons/bs';
import { toast } from 'react-toastify';
import axios from 'axios';
import FloatingInput from '../components/FloatingInput';

const API_URL = `${import.meta.env.VITE_BACKEND_URL || 'http://localhost:5001'}/api/users`;

const STEPS = [
  { key: 'email', label: '1. Email' },
  { key: 'otp', label: '2. Verify code' },
  { key: 'reset', label: '3. New password' },
];

const ForgotPasswordPage = () => {
  const navigate = useNavigate();

  const [step, setStep] = useState('email'); // 'email' | 'otp' | 'reset'
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtp, setDevOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => prev - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const requestOtp = async (targetEmail) => {
    const response = await axios.post(`${API_URL}/forgot-password`, {
      email: targetEmail.trim(),
    });
    const data = response.data;
    setDevOtp(data.devOtp || '');
    setResendCooldown(60);
    toast.success(data.message || 'Mã xác nhận đã được gửi.');
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error('Vui lòng nhập email của bạn.');
      return;
    }

    setLoading(true);
    try {
      await requestOtp(email);
      setStep('otp');
    } catch (error) {
      const msg = error.response?.data?.message || 'Không thể gửi mã xác nhận. Vui lòng thử lại.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return;
    setLoading(true);
    try {
      await requestOtp(email);
    } catch (error) {
      const msg = error.response?.data?.message || 'Không thể gửi lại mã xác nhận.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const trimmedOtp = otp.trim();
    if (!trimmedOtp) {
      toast.error('Vui lòng nhập mã xác nhận 6 số.');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/verify-reset-otp`, {
        email: email.trim(),
        otp: trimmedOtp,
      });
      setResetToken(response.data.resetToken);
      toast.success(response.data.message || 'Xác thực thành công!');
      setStep('reset');
    } catch (error) {
      const msg = error.response?.data?.message || 'Mã xác nhận không đúng hoặc đã hết hạn.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`${API_URL}/reset-password`, {
        resetToken,
        newPassword,
        confirmPassword,
      });
      toast.success(response.data.message || 'Đặt lại mật khẩu thành công!');
      navigate('/login');
    } catch (error) {
      const msg = error.response?.data?.message || 'Không thể đặt lại mật khẩu. Vui lòng thử lại.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const activeStepIndex = STEPS.findIndex((item) => item.key === step);

  return (
    <div className="min-h-screen flex font-sans text-[#191919] bg-white overflow-hidden">
      {/* HEADER */}
      <header className="px-6 py-4 flex justify-between items-center bg-white z-20 absolute w-full top-0 left-0">
        <Link to="/" className="cursor-pointer">
          <svg className="w-28 h-12" viewBox="0 0 117 48" xmlns="http://www.w3.org/2000/svg">
            <path fill="#e53238" d="M24.355 22.759c-.269-5.738-4.412-7.838-8.826-7.813-4.756.026-8.544 2.459-9.183 7.915zM6.234 26.93c.364 5.553 4.208 8.814 9.476 8.785 3.648-.021 6.885-1.524 7.952-4.763l6.306-.035c-1.187 6.568-8.151 8.834-14.145 8.866C4.911 39.844.043 33.865-.002 25.759c-.05-8.927 4.917-14.822 15.765-14.884 8.628-.048 14.978 4.433 15.033 14.291l.01 1.625z" />
            <path fill="#0064d2" d="M46.544 35.429c5.688-.032 9.543-4.148 9.508-10.32s-3.947-10.246-9.622-10.214-9.543 4.148-9.509 10.32 3.974 10.245 9.623 10.214zM30.652.029l6.116-.034.085 15.369c2.978-3.588 7.1-4.65 11.167-4.674 6.817-.037 14.412 4.518 14.468 14.454.045 8.29-5.941 14.407-14.422 14.454-4.463.026-8.624-1.545-11.218-4.681a33.237 33.237 0 01-.19 3.731l-5.994.034c.09-1.915.185-4.364.174-6.322z" />
            <path fill="#f5af02" d="M77.282 25.724c-5.548.216-8.985 1.229-8.965 4.883.013 2.365 1.94 4.919 6.7 4.891 6.415-.035 9.826-3.556 9.794-9.289v-.637c-2.252.02-5.039.054-7.529.152zm13.683 7.506c.01 1.778.071 3.538.232 5.1l-5.688.032a33.381 33.381 0 01-.225-3.825c-3.052 3.8-6.708 4.909-11.783 4.938-7.532.042-11.585-3.915-11.611-8.518-.037-6.665 5.434-9.049 14.954-9.318 2.6-.072 5.529-.1 7.945-.116v-.637c-.026-4.463-2.9-6.285-7.854-6.257-3.68.021-6.368 1.561-6.653 4.2l-6.434.035c.645-6.566 7.53-8.269 13.595-8.3 7.263-.04 13.406 2.508 13.448 10.192z" />
            <path fill="#86b817" d="M91.939 19.852l-4.5-8.362 7.154-.04 10.589 20.922 10.328-21.02 6.486-.048-18.707 37.251-6.85.039 5.382-10.348-9.887-18.393" />
          </svg>
        </Link>
        <div className="text-sm z-20 hidden sm:block">
          Remember your password?{' '}
          <Link to="/login" className="text-[#0654ba] underline hover:no-underline font-medium">
            Sign in
          </Link>
        </div>
      </header>

      {/* LEFT IMAGE */}
      <div className="hidden lg:block w-[55%] relative h-full">
        <img
          src="https://ir.ebaystatic.com/cr/v/c01/buyer_dweb_individual.jpg"
          alt="eBay community"
          className="w-full h-full object-cover object-center"
        />
      </div>

      {/* RIGHT FORM */}
      <div className="w-full lg:w-[45%] flex flex-col justify-center items-center px-6 py-12 lg:py-0 overflow-y-auto h-full">
        <div className="w-full max-w-[440px] pt-16 lg:pt-0">
          {/* Step Progress */}
          <div className="flex items-center justify-between gap-2 mb-6">
            {STEPS.map((item, idx) => {
              const isCompleted = idx < activeStepIndex;
              const isCurrent = idx === activeStepIndex;
              return (
                <div
                  key={item.key}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 rounded-full text-xs font-semibold border transition-colors ${
                    isCurrent
                      ? 'bg-[#191919] text-white border-[#191919]'
                      : isCompleted
                      ? 'bg-green-50 text-green-700 border-green-300'
                      : 'bg-gray-50 text-gray-500 border-gray-200'
                  }`}
                >
                  {isCompleted && <BsCheckCircleFill className="text-green-600 shrink-0" />}
                  <span className="truncate">{item.label}</span>
                </div>
              );
            })}
          </div>

          {step === 'email' && (
            <>
              <h1 className="text-[32px] font-bold text-center mb-2 text-[#191919]">
                Forgot password?
              </h1>
              <p className="text-sm text-[#707070] text-center mb-8">
                Enter the email associated with your account and we&apos;ll send a 6-digit verification code.
              </p>

              <form className="flex flex-col gap-4" onSubmit={handleSendOtp}>
                <FloatingInput
                  label="Email"
                  type="email"
                  name="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full bg-[#3665f3] hover:bg-[#2b50c4] text-white font-bold h-12 rounded-full mt-2 transition-colors text-[16px] cursor-pointer ${
                    loading ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                >
                  {loading ? 'Sending...' : 'Send verification code'}
                </button>
              </form>
            </>
          )}

          {step === 'otp' && (
            <>
              <h1 className="text-[32px] font-bold text-center mb-2 text-[#191919]">
                Check your email
              </h1>
              <p className="text-sm text-[#707070] text-center mb-6">
                Enter the 6-digit verification code sent to <strong className="text-[#191919]">{email}</strong>.
              </p>

              {devOtp && (
                <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2">
                  <span>
                    <strong>Dev mode (SMTP chưa cấu hình):</strong> Mã OTP là{' '}
                    <span className="font-mono font-bold text-sm">{devOtp}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setOtp(devOtp)}
                    className="px-2.5 py-1 rounded bg-amber-200 hover:bg-amber-300 font-semibold text-amber-950 shrink-0 cursor-pointer"
                  >
                    Fill
                  </button>
                </div>
              )}

              <form className="flex flex-col gap-4" onSubmit={handleVerifyOtp}>
                <FloatingInput
                  label="6-digit verification code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  name="otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                />

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full bg-[#3665f3] hover:bg-[#2b50c4] text-white font-bold h-12 rounded-full mt-2 transition-colors text-[16px] cursor-pointer ${
                    loading ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                >
                  {loading ? 'Verifying...' : 'Verify code'}
                </button>

                <div className="flex items-center justify-between text-sm mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('email');
                      setOtp('');
                      setDevOtp('');
                    }}
                    className="text-[#707070] hover:text-[#191919] font-medium cursor-pointer"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    disabled={resendCooldown > 0 || loading}
                    onClick={handleResendOtp}
                    className={`font-bold ${
                      resendCooldown > 0 || loading
                        ? 'text-gray-400 cursor-not-allowed'
                        : 'text-[#0654ba] hover:underline cursor-pointer'
                    }`}
                  >
                    {resendCooldown > 0 ? `Resend code (${resendCooldown}s)` : 'Resend code'}
                  </button>
                </div>
              </form>
            </>
          )}

          {step === 'reset' && (
            <>
              <h1 className="text-[32px] font-bold text-center mb-2 text-[#191919]">
                Create new password
              </h1>
              <p className="text-sm text-[#707070] text-center mb-8">
                Enter your new password for <strong className="text-[#191919]">{email}</strong>.
              </p>

              <form className="flex flex-col gap-4" onSubmit={handleResetPassword}>
                <div className="relative">
                  <FloatingInput
                    label="New password (min 6 characters)"
                    type={showNewPassword ? 'text' : 'password'}
                    name="newPassword"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-4 top-4 text-gray-500 hover:text-black cursor-pointer"
                  >
                    {showNewPassword ? <BsEyeSlash size={20} /> : <BsEye size={20} />}
                  </button>
                </div>

                <div className="relative">
                  <FloatingInput
                    label="Confirm new password"
                    type={showConfirmPassword ? 'text' : 'password'}
                    name="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-4 text-gray-500 hover:text-black cursor-pointer"
                  >
                    {showConfirmPassword ? <BsEyeSlash size={20} /> : <BsEye size={20} />}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full bg-[#3665f3] hover:bg-[#2b50c4] text-white font-bold h-12 rounded-full mt-2 transition-colors text-[16px] cursor-pointer ${
                    loading ? 'opacity-70 cursor-not-allowed' : ''
                  }`}
                >
                  {loading ? 'Updating...' : 'Reset password'}
                </button>
              </form>
            </>
          )}

          <div className="mt-8 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 text-sm text-[#0654ba] font-bold hover:underline"
            >
              <BsArrowLeft /> Back to Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;

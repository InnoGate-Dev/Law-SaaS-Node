'use client';
import { resetPassword } from '../actions';
import { useSearchParams, useRouter } from 'next/navigation';
import { useState } from 'react';

export default function ResetPasswordPage() {
  const token = useSearchParams().get('token') ?? '';
  const router = useRouter();
  const [error, setError] = useState('');

  async function handleSubmit(formData: FormData) {
    formData.append('token', token);
    const result = await resetPassword(formData);
    if (result.error) {
      setError(result.error);
    } else {
      router.push('/sign-in?reset=success');
    }
  }

  return (
    <form action={handleSubmit}>
      {error && <p style={{ color: 'red' }}>{error}</p>}
      <label>New Password</label>
      <input name="password" type="password" minLength={8} required />
      <button type="submit">Reset Password</button>
    </form>
  );
}
'use client';
import { requestPasswordReset } from '../actions';
import { useState } from 'react';

export default function ForgotPasswordPage() {
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(formData: FormData) {
    await requestPasswordReset(formData);
    setSubmitted(true);
  }

  if (submitted) {
    return <p>If that email exists, a reset link has been sent.</p>;
  }

  return (
    <form action={handleSubmit}>
      <label>Email</label>
      <input name="email" type="email" required />
      <button type="submit">Send Reset Link</button>
    </form>
  );
}
'use client';

import { useState, useRef } from 'react';
import { motion } from 'motion/react';
import Image from 'next/image';
import { Send, Mail, MapPin, Phone, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import emailjs from '@emailjs/browser';

interface ContactUsProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function ContactUs({ isOpen, onClose }: ContactUsProps = {}) {
  const form = useRef<HTMLFormElement>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.current) return;

    setIsSubmitting(true);
    
    try {
      await emailjs.sendForm(
        process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID!,
        process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID!,
        form.current,
        process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY!
      );
      
      setIsSubmitting(false);
      setIsSubmitted(true);
      setFormData({ name: '', email: '', subject: '', message: '' });
      setTimeout(() => {
        setIsSubmitted(false);
        if (onClose) onClose();
      }, 1000);
    } catch (error) {
      console.error('EmailJS Error:', error);
      alert('Failed to send message. Please check your connection or try again later.');
      setIsSubmitting(false);
    }
  };

  if (isOpen === false) return null;

  return (
    <div className={onClose ? "fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" : "min-h-[calc(100vh-4rem)] bg-gray-50 flex items-center justify-center p-4 py-12 dark:bg-gray-950"}>
      <div className="relative max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 bg-white dark:bg-gray-950 rounded-3xl overflow-hidden shadow-2xl">
        {onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-2 bg-gray-100/80 hover:bg-gray-200 dark:bg-gray-800/80 dark:hover:bg-gray-700 rounded-full transition-colors text-gray-500 hover:text-gray-900 border border-transparent hover:border-gray-300 backdrop-blur-md"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        
        {/* Left Side: Contact Form & Info */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className={onClose ? "bg-white dark:bg-gray-900 shadow-xl p-8 lg:p-12 flex flex-col justify-center border-r border-gray-100 dark:border-gray-800" : "bg-white dark:bg-gray-900 shadow-xl p-8 lg:p-12 flex flex-col justify-center border-r border-gray-100 dark:border-gray-800"}
        >
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white mb-4">Contact Us</h1>
            <p className="text-lg text-gray-600 dark:text-gray-400 mb-8">
              Have questions or need assistance? Our team is here to help. Reach out to us and we'll get back to you as soon as possible.
            </p>
          </div>
          <form ref={form} onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <label htmlFor="name" className="text-sm font-medium text-gray-700 dark:text-gray-300">Full Name</label>
                <Input 
                  id="name" 
                  name="name" 
                  placeholder="John Doe" 
                  value={formData.name}
                  onChange={handleChange}
                  required 
                  className="w-full bg-gray-50 dark:bg-gray-950 border-gray-200 dark:border-gray-800 h-11"
                />
              </div>
              <div className="space-y-2.5">
                <label htmlFor="email" className="text-sm font-medium text-gray-700 dark:text-gray-300">Email Address</label>
                <Input 
                  id="email" 
                  name="email" 
                  type="email" 
                  placeholder="john@example.com" 
                  value={formData.email}
                  onChange={handleChange}
                  required 
                  className="w-full bg-gray-50 dark:bg-gray-950 border-gray-200 dark:border-gray-800 h-11"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              <label htmlFor="subject" className="text-sm font-medium text-gray-700 dark:text-gray-300">Subject</label>
              <Input 
                id="subject" 
                name="subject" 
                placeholder="How can we help?" 
                value={formData.subject}
                onChange={handleChange}
                required 
                className="w-full bg-gray-50 dark:bg-gray-950 border-gray-200 dark:border-gray-800 h-11"
              />
            </div>

            <div className="space-y-2.5">
              <label htmlFor="message" className="text-sm font-medium text-gray-700 dark:text-gray-300">Message</label>
              <textarea
                id="message"
                name="message"
                rows={5}
                placeholder="Write your message here..."
                value={formData.message}
                onChange={handleChange}
                required
                className="w-full rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-950 px-3 py-3 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-500 disabled:cursor-not-allowed disabled:opacity-50 dark:focus-visible:ring-orange-500 resize-none"
              />
            </div>

            <Button 
              type="submit" 
              className="w-full bg-orange-600 hover:bg-orange-700 text-white transition-all transform active:scale-[0.98] h-12 shadow-lg shadow-orange-600/20"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <span className="flex items-center space-x-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span className="font-medium">Sending Details...</span>
                </span>
              ) : isSubmitted ? (
                 <span className="flex items-center space-x-2">
                  <span className="font-medium">Message Sent Successfully!</span>
                </span>
              ) : (
                <span className="flex items-center space-x-2">
                  <Send className="w-4 h-4" />
                  <span className="font-medium">Send Message</span>
                </span>
              )}
            </Button>
          </form>
        </motion.div>

        {/* Right Side: Image */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="relative hidden lg:block bg-gray-50 dark:bg-gray-900"
        >
          <Image 
            src="/Judicial-Interest-rates-1024x491-1.png"
            alt="Judicial Interest Rates"
            width={1024}
            height={491}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </motion.div>
      </div>
    </div>
  );
}

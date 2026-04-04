'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { Send, Mail, MapPin, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function ContactUs() {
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
    setIsSubmitting(true);
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsSubmitting(false);
    setIsSubmitted(true);
    setFormData({ name: '', email: '', subject: '', message: '' });
    setTimeout(() => setIsSubmitted(false), 5000);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50 flex items-center justify-center p-4 py-12 dark:bg-gray-950">
      <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10">
        
        {/* Left Side: Contact Information */}
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6 }}
          className="flex flex-col justify-center space-y-8"
        >
          <div>
            <h1 className="text-4xl font-bold tracking-tight text-gray-900 dark:text-white mb-4">Get in Touch</h1>
            <p className="text-lg text-gray-600 dark:text-gray-400">
              Have questions or need assistance? Our team is here to help. Reach out to us and we'll get back to you as soon as possible.
            </p>
          </div>

          <div className="space-y-6">
            <motion.div whileHover={{ scale: 1.02 }} className="flex items-start space-x-4 p-4 rounded-xl bg-white/50 dark:bg-gray-900/50 hover:bg-white dark:hover:bg-gray-900 transition-colors border border-transparent hover:border-gray-200 dark:hover:border-gray-800">
               <div className="bg-orange-100 dark:bg-orange-900/30 p-3 rounded-full shrink-0">
                 <Mail className="w-6 h-6 text-orange-600 dark:text-orange-500" />
               </div>
               <div>
                 <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Email Us</h3>
                 <p className="text-gray-600 dark:text-gray-400 mt-1">support@nithiai.com</p>
               </div>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} className="flex items-start space-x-4 p-4 rounded-xl bg-white/50 dark:bg-gray-900/50 hover:bg-white dark:hover:bg-gray-900 transition-colors border border-transparent hover:border-gray-200 dark:hover:border-gray-800">
               <div className="bg-orange-100 dark:bg-orange-900/30 p-3 rounded-full shrink-0">
                 <Phone className="w-6 h-6 text-orange-600 dark:text-orange-500" />
               </div>
               <div>
                 <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Call Us</h3>
                 <p className="text-gray-600 dark:text-gray-400 mt-1">+1 (555) 123-4567</p>
               </div>
            </motion.div>

            <motion.div whileHover={{ scale: 1.02 }} className="flex items-start space-x-4 p-4 rounded-xl bg-white/50 dark:bg-gray-900/50 hover:bg-white dark:hover:bg-gray-900 transition-colors border border-transparent hover:border-gray-200 dark:hover:border-gray-800">
               <div className="bg-orange-100 dark:bg-orange-900/30 p-3 rounded-full shrink-0">
                 <MapPin className="w-6 h-6 text-orange-600 dark:text-orange-500" />
               </div>
               <div>
                 <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Visit Us</h3>
                 <p className="text-gray-600 dark:text-gray-400 mt-1">123 Legal Avenue, Suite 100<br/>San Francisco, CA 94105</p>
               </div>
            </motion.div>
          </div>
        </motion.div>

        {/* Right Side: Contact Form */}
        <motion.div
          initial={{ opacity: 0, x: 50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="bg-white dark:bg-gray-900 rounded-3xl shadow-xl p-8 border border-gray-100 dark:border-gray-800"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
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
      </div>
    </div>
  );
}

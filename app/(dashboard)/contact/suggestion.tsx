'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lightbulb, X, Send, CheckCircle, HelpCircle, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { submitSuggestion } from './actions';

interface FormData {
  title: string;
  description: string;
}

interface FormErrors {
  title?: string;
  description?: string;
}

const initialFormData: FormData = {
  title: '',
  description: '',
};

interface FeatureRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function FeatureRequestModal({ isOpen, onClose }: FeatureRequestModalProps) {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const validate = (): boolean => {
    const newErrors: FormErrors = {};
    if (!formData.title.trim()) newErrors.title = 'A title is required.';
    if (!formData.description.trim()) {
      newErrors.description = 'Please describe your request.';
    } else if (formData.description.trim().length < 10) {
      newErrors.description = 'Description must be at least 10 characters.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    
    setIsSubmitting(true);
    
    try {
      const data = new FormData();
      data.append('title', formData.title);
      data.append('description', formData.description);
      
      const result = await submitSuggestion({}, data);
      
      if (result.error) {
        setErrors({ title: result.error });
        setIsSubmitting(false);
        return;
      }

      setIsSubmitting(false);
      setIsSubmitted(true);
      
      // Reset form after a delay
      setTimeout(() => {
        handleClose();
        setTimeout(() => {
          setIsSubmitted(false);
          setFormData(initialFormData);
        }, 300);
      }, 2500);
    } catch (error) {
      console.error('Submission error:', error);
      setErrors({ title: 'An unexpected error occurred. Please try again.' });
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    onClose();
    if (!isSubmitted) {
      setErrors({});
    }
  };


  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative w-full max-w-lg bg-white dark:bg-gray-950 rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden z-10"
          >
            {/* Header */}
            <div className="p-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50/50 dark:bg-gray-900/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center">
                  <Lightbulb className="w-5 h-5 text-orange-600 dark:text-orange-500" />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 dark:text-white">Do you have any suggestions?</h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">We'd love to hear your suggestions</p>
                </div>
              </div>
              <button
                onClick={handleClose}
                aria-label="Close"
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {isSubmitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center justify-center py-10 text-center"
                >
                  <div className="w-16 h-16 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mb-6">
                    <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-500" />
                  </div>
                  <h4 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Suggestion Submitted!</h4>
                  <p className="text-gray-500 dark:text-gray-400 max-w-xs">
                    Thank you for your valuable feedback. We'll review your suggestion shortly.
                  </p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">

                  {/* Title */}
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Title</label>
                    <Input
                      placeholder="e.g. Add dark mode to dashboard"
                      value={formData.title}
                      onChange={(e) => {
                        setFormData({ ...formData, title: e.target.value });
                        if (errors.title) setErrors({ ...errors, title: undefined });
                      }}
                      className={`h-11 bg-gray-50 dark:bg-gray-900 border-gray-200 dark:border-gray-800 focus:ring-orange-500 ${
                        errors.title ? 'border-red-500 focus:ring-red-500' : ''
                      }`}
                    />
                    {errors.title && (
                      <p className="text-[11px] text-red-500 font-medium ml-1">{errors.title}</p>
                    )}
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-sm font-semibold text-gray-700 dark:text-gray-300">Description</label>
                      <span className="text-[10px] text-gray-400 tabular-nums">
                        {formData.description.length} chars
                      </span>
                    </div>
                    <textarea
                      placeholder="Tell us more about your idea..."
                      value={formData.description}
                      onChange={(e) => {
                        setFormData({ ...formData, description: e.target.value });
                        if (errors.description) setErrors({ ...errors, description: undefined });
                      }}
                      rows={4}
                      className={`w-full rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900 px-4 py-3 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-orange-500 dark:focus-visible:ring-orange-500 resize-none ${
                        errors.description ? 'border-red-500 focus-visible:ring-red-500' : ''
                      }`}
                    />
                    {errors.description && (
                      <p className="text-[11px] text-red-500 font-medium ml-1">{errors.description}</p>
                    )}
                  </div>

                  {/* Footer Action */}
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full bg-amber-500 hover:bg-amber-400 text-white h-12 rounded-2xl shadow-lg shadow-amber-600/20 transition-all active:scale-[0.98]"
                  >
                    {isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Submitting...</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-2 font-bold uppercase tracking-wider text-xs">
                        <Send className="w-4 h-4" />
                        Submit Request
                      </span>
                    )}
                  </Button>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

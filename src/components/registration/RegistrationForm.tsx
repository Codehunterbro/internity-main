
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import { usePurchasedCourses } from '@/contexts/PurchasedCoursesContext';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { createStudentRegistration, StudentRegistrationData } from '@/services/studentRegistrationService';
import { initiatePayment, loadRazorpayScript, createRazorpayOptions, createModalIsolationStyles, removeModalIsolationStyles } from '@/services/PaymentService';
import { savePurchasedCourses } from '@/services/coursePurchaseService';
import { updateRegistrationPayment } from '@/services/studentRegistrationService';

const formSchema = z.object({
  full_name: z.string().min(1, 'Name is required'),
  college_name: z.string().min(1, 'College name is required'),
  semester: z.enum(['1', '2', '3', '4', '5', '6', '7', '8'], {
    required_error: 'Please select a semester'
  }),
  branch: z.string().min(1, 'Branch is required'),
  has_backlogs: z.boolean(),
  last_semester_score: z.number().min(0, 'Score must be at least 0').max(10, 'Score cannot be more than 10'),
  ai_thoughts: z.string().min(10, 'Please provide your thoughts (minimum 10 characters)')
});

type FormData = z.infer<typeof formSchema>;

interface RegistrationFormProps {
  isOpen: boolean;
  onClose: () => void;
  onRegistrationComplete?: () => void;
}

const RegistrationForm = ({
  isOpen,
  onClose,
  onRegistrationComplete
}: RegistrationFormProps) => {
  const { selectedCourses, clearCart } = useCart();
  const { addPurchasedCourses } = usePurchasedCourses();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState<'form' | 'confirmation'>('form');
  const [isPaymentProcessing, setIsPaymentProcessing] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      full_name: '',
      college_name: '',
      semester: '1',
      branch: '',
      has_backlogs: false,
      last_semester_score: 0,
      ai_thoughts: ''
    }
  });

  const onSubmit = async (data: FormData) => {
    try {
      // Save registration data
      await createStudentRegistration(data as StudentRegistrationData);

      // Move to confirmation step
      setStep('confirmation');
    } catch (error) {
      console.error('Registration error:', error);
      toast({
        title: 'Registration Error',
        description: 'There was an error during registration. Please try again.',
        variant: 'destructive'
      });
    }
  };

  const handlePayment = async () => {
    if (isPaymentProcessing) return;

    try {
      if (!user) {
        toast({
          title: 'Authentication Required',
          description: 'Please log in to continue',
          variant: 'destructive'
        });
        navigate('/login');
        return;
      }

      setIsPaymentProcessing(true);

      // Load Razorpay script
      const isScriptLoaded = await loadRazorpayScript();
      if (!isScriptLoaded) {
        toast({
          title: 'Payment Error',
          description: 'Could not load payment gateway. Please try again.',
          variant: 'destructive'
        });
        return;
      }

      // Initiate payment
      const paymentData = await initiatePayment(1000, 'registration', user.id);

      // Apply modal isolation styles
      const isolationStyles = createModalIsolationStyles();
      document.head.appendChild(isolationStyles);

      // Configure Razorpay options with enhanced isolation
      const razorpayOptions = createRazorpayOptions(paymentData, {
        handler: async function (response: any) {
          try {
            // Clean up isolation styles immediately
            removeModalIsolationStyles();

            // Update payment status in registration
            await updateRegistrationPayment(response.razorpay_payment_id);

            // Save course selections to student_transactions table
            await savePurchasedCourses(selectedCourses.map(course => course.id));

            // Add purchased courses to the user's profile
            await addPurchasedCourses(selectedCourses.map(course => ({
              id: course.id,
              course_id: course.id,
              title: course.title,
              image: course.image || '',
              lessonsCompleted: 0,
              totalLessons: 45,
              duration: "6 Month"
            })));

            // Clear cart
            clearCart();

            // Show success message
            toast({
              title: 'Registration Complete',
              description: 'Your registration was successful! You can now access your courses.'
            });

            // Close dialog and call completion callback
            onClose();
            if (onRegistrationComplete) {
              onRegistrationComplete();
            } else {
              navigate('/dashboard/my-courses');
            }
          } catch (error) {
            console.error('Payment completion error:', error);
            toast({
              title: 'Error',
              description: 'Payment was received but there was an error updating your registration. Please contact support.',
              variant: 'destructive'
            });
          } finally {
            setIsPaymentProcessing(false);
          }
        },
        prefill: {
          email: user.email
        }
      });

      // Enhanced event handlers for better isolation
      const razorpay = (window as any).Razorpay;
      if (!razorpay) {
        throw new Error('Razorpay not loaded');
      }

      const rzp = new razorpay(razorpayOptions);

      // Enhanced cleanup handlers
      rzp.on('payment.failed', function (response: any) {
        console.error('Payment failed:', response.error);
        removeModalIsolationStyles();
        setIsPaymentProcessing(false);
        toast({
          title: 'Payment Failed',
          description: response.error.description || 'Payment was unsuccessful',
          variant: 'destructive',
        });
      });

      rzp.on('payment.cancel', function () {
        console.log('Payment cancelled by user');
        removeModalIsolationStyles();
        setIsPaymentProcessing(false);
      });

      // Apply body class for modal isolation
      document.body.classList.add('razorpay-checkout-open');

      // Open Razorpay checkout
      rzp.open();

    } catch (error) {
      console.error('Payment initialization error:', error);
      removeModalIsolationStyles();
      setIsPaymentProcessing(false);
      toast({
        title: 'Payment Error',
        description: 'There was an error initiating payment. Please try again.',
        variant: 'destructive'
      });
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-hidden flex flex-col rounded-2xl border-0 shadow-2xl bg-gradient-to-br from-white to-purple-50">
        {step === 'form' ? (
          <>
            <DialogHeader className="flex-shrink-0 text-center pb-6 pt-2">
              <DialogTitle className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Student Registration
              </DialogTitle>
              <p className="text-gray-600 mt-2">Join our learning community</p>
            </DialogHeader>
            
            <div className="flex-1 overflow-y-auto px-2">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
                  <FormField
                    control={form.control}
                    name="full_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">Full Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter your full name" 
                            {...field} 
                            className="rounded-xl border-2 border-purple-100 focus:border-purple-400 transition-all duration-200 py-3"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <FormField
                    control={form.control}
                    name="college_name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">College Name</FormLabel>
                        <FormControl>
                          <Input 
                            placeholder="Enter your college name" 
                            {...field} 
                            className="rounded-xl border-2 border-purple-100 focus:border-purple-400 transition-all duration-200 py-3"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="semester"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-medium">Semester</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger className="rounded-xl border-2 border-purple-100 focus:border-purple-400 transition-all duration-200 py-3">
                                <SelectValue placeholder="Select semester" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-xl">
                              {['1', '2', '3', '4', '5', '6', '7', '8'].map(sem => (
                                <SelectItem key={sem} value={sem} className="rounded-lg">Semester {sem}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="branch"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-medium">Branch</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="E.g., Computer Science" 
                              {...field} 
                              className="rounded-xl border-2 border-purple-100 focus:border-purple-400 transition-all duration-200 py-3"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <FormField
                      control={form.control}
                      name="has_backlogs"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-xl border-2 border-purple-100 p-4 bg-purple-50/50">
                          <div className="space-y-0.5">
                            <FormLabel className="text-gray-700 font-medium">Do you have any backlogs?</FormLabel>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              className="data-[state=checked]:bg-purple-600"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control}
                      name="last_semester_score"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-gray-700 font-medium">Last Semester Score (GPA)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              placeholder="Enter GPA (0-10)"
                              {...field}
                              onChange={e => field.onChange(parseFloat(e.target.value))}
                              min={0}
                              max={10}
                              step={0.01}
                              className="rounded-xl border-2 border-purple-100 focus:border-purple-400 transition-all duration-200 py-3"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  
                  <FormField
                    control={form.control}
                    name="ai_thoughts"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-gray-700 font-medium">What are your thoughts on AI?</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Share your thoughts on AI and its impact..."
                            className="resize-none rounded-xl border-2 border-purple-100 focus:border-purple-400 transition-all duration-200 min-h-[100px]"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  
                  <DialogFooter className="flex-shrink-0 pt-6 gap-3">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={onClose} 
                      className="rounded-xl border-2 border-gray-200 hover:border-gray-300 transition-all duration-200"
                    >
                      Cancel
                    </Button>
                    <Button 
                      type="submit"
                      className="rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 transition-all duration-200 px-8"
                    >
                      Continue
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </div>
          </>
        ) : (
          <>
            <DialogHeader className="flex-shrink-0 text-center pb-6 pt-2">
              <DialogTitle className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
                Complete Registration
              </DialogTitle>
              <p className="text-gray-600 mt-2">Secure your spot in our program</p>
            </DialogHeader>
            
            <div className="flex-1 overflow-y-auto px-2">
              <div className="py-6 space-y-6">
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-2xl p-6 text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <span className="text-green-600 text-2xl font-bold">0%</span>
                  </div>
                  <h3 className="text-xl font-bold text-green-700 mb-2">Risk-Free Registration</h3>
                  <p className="text-gray-700">Your full fee will be refunded if you don't get selected.</p>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-semibold text-lg text-gray-800">Selected Courses:</h4>
                  <div className="space-y-3">
                    {selectedCourses.map(course => (
                      <div key={course.id} className="flex items-center p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-2xl border border-purple-200">
                        <div className="h-12 w-12 bg-gradient-to-br from-purple-100 to-blue-100 rounded-xl mr-4 overflow-hidden flex-shrink-0">
                          {course.image && (
                            <img src={course.image} alt={course.title} className="h-full w-full object-cover" />
                          )}
                        </div>
                        <span className="font-medium text-gray-800">{course.title}</span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 pt-6 border-t-2 border-gray-200">
                    <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-4 border border-blue-200">
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-gray-800">Registration Fee:</span>
                        <span className="text-2xl font-bold text-purple-600">₹1,000</span>
                      </div>
                      <p className="text-sm text-gray-600 mt-2">Secure your spot • Remaining amount due before course starts</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            
            <DialogFooter className="flex-shrink-0 flex-col sm:flex-row gap-3 pt-6">
              <Button 
                variant="outline" 
                onClick={() => setStep('form')}
                className="rounded-xl border-2 border-gray-200 hover:border-gray-300 transition-all duration-200"
                disabled={isPaymentProcessing}
              >
                Back
              </Button>
              <Button 
                onClick={handlePayment} 
                className="rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 transition-all duration-200 px-8"
                disabled={isPaymentProcessing}
              >
                {isPaymentProcessing ? "Processing..." : "Pay & Register Yourself"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default RegistrationForm;

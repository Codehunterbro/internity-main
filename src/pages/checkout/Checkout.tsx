import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/CartContext';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, ShoppingCart, CreditCard, Clock, CheckCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import { formatRemainingTime } from '@/services/checkoutSettingsService';
import { savePurchasedCourses } from '@/services/coursePurchaseService';
import { useCoursePrice } from '@/hooks/useCoursePrice';
import CoursePrice from '@/components/courses/CoursePrice';
import { initiatePayment, loadRazorpayScript } from '@/services/PaymentService';

type Course = {
  id: string;
  title: string;
  price: number;
  image: string;
};

const Checkout = () => {
  const navigate = useNavigate();
  const { selectedCourses, clearCart, isCheckoutEnabled, checkoutAvailableAfter, removeCourse } = useCart();
  const { user } = useAuth();
  const [isProcessing, setIsProcessing] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState('');
  const [coursePrices, setCoursePrices] = useState<{ [courseId: string]: number }>({});
  const [isLoadingPrices, setIsLoadingPrices] = useState(true);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  // Calculate total from fetched prices
  const calculateTotal = () => {
    return selectedCourses.reduce((total, course) => {
      const fetchedPrice = coursePrices[course.id];
      return total + (fetchedPrice || 0);
    }, 0);
  };

  const finalAmount = calculateTotal();

  // Load Razorpay script on component mount
  useEffect(() => {
    loadRazorpayScript();
  }, []);

  useEffect(() => {
    if (checkoutAvailableAfter) {
      const updateTimeRemaining = () => {
        setTimeRemaining(formatRemainingTime(checkoutAvailableAfter));
      };
      
      updateTimeRemaining();
      const interval = setInterval(updateTimeRemaining, 60000);
      
      return () => clearInterval(interval);
    }
  }, [checkoutAvailableAfter]);

  // Track when all prices are loaded
  useEffect(() => {
    const allPricesLoaded = selectedCourses.every(course => coursePrices[course.id] !== undefined);
    if (allPricesLoaded && selectedCourses.length > 0) {
      setIsLoadingPrices(false);
    } else if (selectedCourses.length === 0) {
      setIsLoadingPrices(false);
    }
  }, [coursePrices, selectedCourses]);

  const handlePayment = async () => {
    if (!user) {
      toast.error('Please log in to complete your purchase');
      navigate('/login');
      return;
    }

    if (selectedCourses.length === 0) {
      toast.error('Please select at least one course');
      return;
    }

    if (!agreedToTerms) {
      toast.error('Please agree to the terms and conditions to proceed');
      return;
    }

    if (finalAmount <= 0) {
      toast.error('Invalid payment amount');
      return;
    }

    try {
      setIsProcessing(true);
      
      // Use the first course for payment initiation
      const courseId = selectedCourses[0]?.id;
      if (!courseId) {
        throw new Error('No course selected');
      }

      const paymentData = await initiatePayment(finalAmount, courseId, user.id);

      const options = {
        key: paymentData.key_id,
        amount: paymentData.amount,
        currency: paymentData.currency,
        name: "Internity Education",
        description: "Course Purchase",
        order_id: paymentData.order_id,
        handler: async (response: any) => {
          console.log('Payment successful:', response);
          
          // Save the courses as purchased
          const courseIds = selectedCourses.map(course => course.id);
          await savePurchasedCourses(courseIds);
          
          toast.success('Payment successful! You now have access to your courses.');
          clearCart();
          navigate('/dashboard');
        },
        prefill: {
          name: user.user_metadata?.full_name || user.email,
          email: user.email,
        },
        theme: {
          color: "#7C3AED",
        },
      };

      const razorpay = (window as any).Razorpay;
      if (!razorpay) {
        throw new Error('Razorpay not loaded');
      }

      const rzp = new razorpay(options);
      rzp.open();

    } catch (error) {
      console.error('Payment error:', error);
      toast.error('Payment failed. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isCheckoutEnabled) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard/courses')}
            className="mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Courses
          </Button>

          <Card>
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-8 h-8 text-yellow-600" />
              </div>
              <CardTitle className="text-2xl">Checkout Coming Soon</CardTitle>
              <CardDescription className="text-lg">
                {checkoutAvailableAfter ? formatRemainingTime(checkoutAvailableAfter) : 'Checkout will be available soon'}
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <p className="text-gray-600 mb-6">
                We're preparing an amazing learning experience for you. 
                Course purchases will be available very soon!
              </p>
              <Button onClick={() => navigate('/dashboard/courses')}>
                Browse Courses
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (selectedCourses.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto px-4">
          <Button
            variant="ghost"
            onClick={() => navigate('/dashboard/courses')}
            className="mb-6"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Courses
          </Button>

          <Card>
            <CardHeader className="text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <ShoppingCart className="w-8 h-8 text-gray-400" />
              </div>
              <CardTitle className="text-2xl">Your cart is empty</CardTitle>
              <CardDescription>
                Add some courses to your cart to proceed with checkout
              </CardDescription>
            </CardHeader>
            <CardContent className="text-center">
              <Button onClick={() => navigate('/dashboard/courses')}>
                Browse Courses
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <Button
          variant="ghost"
          onClick={() => navigate('/dashboard/courses')}
          className="mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Courses
        </Button>

        <div className="max-w-2xl mx-auto">
          {/* Order Summary Card */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="text-xl">Order Summary</CardTitle>
              <CardDescription>Review your selection</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Course Items */}
              {selectedCourses.map((course) => (
                <CourseItem 
                  key={course.id} 
                  course={course} 
                  onRemove={removeCourse}
                  onPriceLoaded={(price) => {
                    setCoursePrices(prev => ({
                      ...prev,
                      [course.id]: price
                    }));
                  }}
                />
              ))}
              
              <Separator />
              
              {/* Pricing Summary - Just show the total */}
              <div className="space-y-2">
                <div className="flex justify-between font-bold text-lg">
                  <span>Total ({selectedCourses.length} course{selectedCourses.length > 1 ? 's' : ''})</span>
                  <span>
                    {isLoadingPrices ? (
                      <span className="text-sm text-gray-500">Loading...</span>
                    ) : (
                      `₹${finalAmount.toLocaleString('en-IN')}`
                    )}
                  </span>
                </div>
              </div>
              
              {/* Terms and Conditions Checkbox */}
              <div className="flex items-start space-x-3 p-4 bg-gray-50 rounded-lg">
                <Checkbox
                  id="terms"
                  checked={agreedToTerms}
                  onCheckedChange={(checked) => setAgreedToTerms(checked as boolean)}
                />
                <div className="grid gap-1.5 leading-none">
                  <label
                    htmlFor="terms"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    I agree to the terms and conditions
                  </label>
                  <p className="text-xs text-muted-foreground">
                    By checking this box, you agree to our{' '}
                    <a href="/legal/terms" className="text-blue-600 hover:underline" target="_blank">
                      Terms and Conditions
                    </a>{' '}
                    and{' '}
                    <a href="/legal/privacy" className="text-blue-600 hover:underline" target="_blank">
                      Privacy Policy
                    </a>
                    .
                  </p>
                </div>
              </div>
              
              {/* Program Benefits */}
              <div className="bg-gray-50 rounded-lg p-4 mt-6">
                <h4 className="font-medium mb-3">Program Benefits:</h4>
                <ul className="space-y-2">
                  <li className="flex items-start text-sm">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                    <span>6 months intensive learning phase</span>
                  </li>
                  <li className="flex items-start text-sm">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                    <span>6 months internship with industry partners</span>
                  </li>
                  <li className="flex items-start text-sm">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                    <span>Personalized mentorship and career guidance</span>
                  </li>
                  <li className="flex items-start text-sm">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                    <span>Industry-recognized certification</span>
                  </li>
                </ul>
              </div>
              
              {/* Checkout Button */}
              <Button
                onClick={handlePayment}
                disabled={isProcessing || isLoadingPrices || finalAmount <= 0 || !agreedToTerms}
                className="w-full bg-brand-purple hover:bg-brand-purple/90 py-6 text-lg font-semibold mt-6"
                size="lg"
              >
                {isProcessing ? 'Processing...' : 
                 isLoadingPrices ? 'Loading Prices...' :
                 !agreedToTerms ? 'Agree to Terms to Continue' :
                 `Pay ₹${finalAmount.toLocaleString('en-IN')} & Enroll Now`}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

// Individual Course Item Component
const CourseItem = ({ 
  course, 
  onRemove, 
  onPriceLoaded 
}: { 
  course: Course; 
  onRemove: (id: string) => void;
  onPriceLoaded: (price: number) => void;
}) => {
  const { price, isLoading } = useCoursePrice(course.id);

  useEffect(() => {
    if (price !== null) {
      onPriceLoaded(price);
    }
  }, [price, onPriceLoaded]);

  return (
    <div className="flex items-start gap-4 p-4 bg-white rounded-lg border">
      <div className="w-20 h-16 bg-gray-100 rounded-md overflow-hidden flex-shrink-0">
        <img 
          src={course.image} 
          alt={course.title}
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.src = "/placeholder.svg";
          }}
        />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-base mb-1 line-clamp-2">{course.title}</h4>
        <div className="text-brand-purple font-semibold">
          {isLoading ? (
            <span className="text-sm text-gray-500">Loading price...</span>
          ) : (
            <CoursePrice courseId={course.id} />
          )}
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => onRemove(course.id)}
        className="text-gray-400 hover:text-red-500 flex-shrink-0"
      >
        <X className="h-4 w-4" />
      </Button>
    </div>
  );
};

export default Checkout;

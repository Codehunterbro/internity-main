
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface CoursePriceProps {
  courseId: string | number;
  className?: string;
  showCurrency?: boolean;
}

const CoursePrice = ({ courseId, className = "", showCurrency = true }: CoursePriceProps) => {
  const [price, setPrice] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const fetchPrice = async () => {
      try {
        setIsLoading(true);
        setError(false);
        
        const { data, error: fetchError } = await supabase
          .from('courses')
          .select('price')
          .eq('id', String(courseId))
          .single();

        if (fetchError) {
          console.error('Error fetching course price:', fetchError);
          setError(true);
        } else {
          setPrice(data?.price || 0);
        }
      } catch (err) {
        console.error('Failed to fetch price:', err);
        setError(true);
      } finally {
        setIsLoading(false);
      }
    };

    if (courseId) {
      fetchPrice();
    }
  }, [courseId]);

  if (isLoading) {
    return <span className={className}>Loading price...</span>;
  }

  if (error || price === null) {
    return <span className={className}>Price unavailable</span>;
  }

  const formattedPrice = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
  }).format(price);

  return <span className={className}>{formattedPrice}</span>;
};

export default CoursePrice;

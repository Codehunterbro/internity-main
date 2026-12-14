
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useCoursePrice = (courseId: string | number) => {
  const [price, setPrice] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchPrice = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        const { data, error: fetchError } = await supabase
          .from('courses')
          .select('price')
          .eq('id', String(courseId))
          .single();

        if (fetchError) {
          console.error('Error fetching course price:', fetchError);
          setError('Failed to fetch price');
        } else {
          setPrice(data?.price || 0);
        }
      } catch (err) {
        console.error('Failed to fetch price:', err);
        setError('Price unavailable');
      } finally {
        setIsLoading(false);
      }
    };

    if (courseId) {
      fetchPrice();
    }
  }, [courseId]);

  return { price, isLoading, error };
};

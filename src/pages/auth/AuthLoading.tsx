
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import AuthLoadingScreen from '@/components/auth/AuthLoadingScreen';

const AuthLoading = () => {
  const navigate = useNavigate();
  const [message, setMessage] = useState('Processing your authentication...');
  
  useEffect(() => {
    // Check if the user is already logged in
    const checkAuthStatus = async () => {
      try {
        setMessage('Checking authentication status...');
        
        // Try to get the current session
        const { data } = await supabase.auth.getSession();
        
        if (data?.session) {
          // User is logged in, redirect to dashboard
          setMessage('Authentication successful! Redirecting...');
          setTimeout(() => navigate('/dashboard', { replace: true }), 1000);
        } else {
          // No session, redirect to login after a delay
          setMessage('Please log in to continue');
          setTimeout(() => navigate('/login', { replace: true }), 2000);
        }
      } catch (error) {
        console.error('Error checking auth status:', error);
        setMessage('Something went wrong. Redirecting to login...');
        setTimeout(() => navigate('/login', { replace: true }), 2000);
      }
    };

    checkAuthStatus();
  }, [navigate]);

  return <AuthLoadingScreen message={message} showProgress={true} />;
};

export default AuthLoading;

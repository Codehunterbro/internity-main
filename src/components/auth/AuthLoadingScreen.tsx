
import { useEffect, useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';

interface AuthLoadingScreenProps {
  message?: string;
  showProgress?: boolean;
}

const AuthLoadingScreen = ({ 
  message = "Authenticating with Google...", 
  showProgress = true 
}: AuthLoadingScreenProps) => {
  const [progress, setProgress] = useState(10);

  useEffect(() => {
    if (!showProgress) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval);
          return 90;
        }
        return prev + 15;
      });
    }, 500);

    return () => clearInterval(interval);
  }, [showProgress]);

  return (
    <div className="h-screen flex flex-col items-center justify-center bg-gray-50">
      <div className="max-w-md w-full p-6 bg-white rounded-lg shadow-md text-center">
        <div className="mb-6">
          <div className="w-16 h-16 mx-auto mb-4 bg-brand-purple rounded-full flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-white border-t-transparent rounded-full animate-spin"></div>
          </div>
          <h1 className="text-2xl font-bold mb-2">Internity</h1>
          <p className="text-gray-600">{message}</p>
        </div>
        
        {showProgress && (
          <div className="space-y-4">
            <Progress value={progress} className="mb-4" />
          </div>
        )}
        
        <div className="space-y-4 mt-6">
          <div className="flex items-center justify-center space-x-4">
            <div className="rounded-full h-3 w-3 bg-brand-purple animate-pulse"></div>
            <div className="rounded-full h-3 w-3 bg-brand-purple animate-pulse delay-150"></div>
            <div className="rounded-full h-3 w-3 bg-brand-purple animate-pulse delay-300"></div>
            <div className="rounded-full h-3 w-3 bg-brand-purple animate-pulse delay-450"></div>
          </div>
          
          <div className="w-full space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6 mx-auto" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthLoadingScreen;

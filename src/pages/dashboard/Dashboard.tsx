import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Calendar, Clock, GraduationCap, Trophy, FileText, AlertCircle } from 'lucide-react';
import ActivityCalendar from '@/components/dashboard/ActivityCalendar';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { fetchUserProjects, DashboardProject } from '@/services/dashboardProjectService';
const Dashboard = () => {
  const {
    user
  } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [pendingProjects, setPendingProjects] = useState<DashboardProject[]>([]);
  useEffect(() => {
    const fetchUserProfile = async () => {
      if (user?.id) {
        const {
          data,
          error
        } = await supabase.from('profiles').select('full_name').eq('id', user.id).single();
        if (!error && data?.full_name) {
          const extractedFirstName = data.full_name.split(' ')[0];
          setFirstName(extractedFirstName);
        } else {
          // Fallback to user metadata or email
          const fullName = user?.user_metadata?.full_name;
          if (fullName) {
            const extractedFirstName = fullName.split(' ')[0];
            setFirstName(extractedFirstName);
          } else {
            setFirstName('Student');
          }
        }
      }
    };
    const loadPendingProjects = async () => {
      if (user?.id) {
        const projects = await fetchUserProjects(user.id);
        const pending = projects.filter(p => p.status === 'pending' || p.status === 'not_submitted').slice(0, 2);
        setPendingProjects(pending);
      }
    };
    fetchUserProfile();
    loadPendingProjects();
  }, [user]);

  // Mock data for the dashboard
  const stats = [{
    title: 'Courses Enrolled',
    value: '3',
    icon: <GraduationCap className="h-6 w-6 md:h-5 md:w-5 text-brand-purple" />,
    change: '+1 this month',
    trend: 'up'
  }, {
    title: 'Completed Lessons',
    value: '24',
    icon: <Activity className="h-6 w-6 md:h-5 md:w-5 text-green-500" />,
    change: '70% complete',
    trend: 'up'
  }, {
    title: 'Hours Learned',
    value: '48',
    icon: <Clock className="h-6 w-6 md:h-5 md:w-5 text-yellow-500" />,
    change: '+12 this week',
    trend: 'up'
  }, {
    title: 'Achievements',
    value: '5',
    icon: <Trophy className="h-6 w-6 md:h-5 md:w-5 text-orange-500" />,
    change: 'Bronze level',
    trend: 'neutral'
  }];

  // Mock calendar data for the GitHub-style contribution graph (full year)
  const calendarData = Array(12).fill(null).map((_, monthIdx) => ({
    month: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][monthIdx],
    days: Array(7).fill(null).map(() => Array(5).fill(null).map((_, idx) => ({
      type: ['present', 'absent', 'project'][Math.floor(Math.random() * 3)] as 'present' | 'absent' | 'project',
      day: idx + 1
    })))
  }));

  // Mock achievements
  const achievements = [{
    id: 1,
    title: "Advanced Python Programming Course",
    institution: "INTERNITY"
  }, {
    id: 2,
    title: "Web Development Fundamentals",
    institution: "INTERNITY"
  }, {
    id: 3,
    title: "UI/UX Design Principles",
    institution: "INTERNITY"
  }, {
    id: 4,
    title: "Mobile App Development",
    institution: "INTERNITY"
  }];
  const formatDeadline = (deadline: string) => {
    try {
      const date = new Date(deadline);
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        day: '2-digit',
        month: 'short'
      });
    } catch {
      return deadline;
    }
  };
  return <DashboardLayout>
      <div className="p-6 space-y-8">
        <div>
          <h1 className="text-2xl font-bold mb-2">Hi {firstName}!</h1>
        </div>

        {/* Activity Calendar - GitHub style (full year) */}
        <div>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold">Activity</h2>
          </div>
          <Card>
            <CardContent className="p-6">
              <ActivityCalendar data={calendarData} />
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6">
          {/* Pending Projects */}
          <Card>
            <CardHeader className="pb-0">
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg">Pending Projects</CardTitle>
                <Link to="/dashboard/projects" className="text-purple-600 text-sm font-medium">
                  View All
                </Link>
              </div>
            </CardHeader>
            <CardContent className="p-5">
              <div className="space-y-4">
                {pendingProjects.length > 0 ? pendingProjects.map(project => <div key={project.id} className="bg-gray-50 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-gray-500" />
                          <h4 className="font-medium">{project.title}</h4>
                        </div>
                        <div className="flex items-center gap-1 text-yellow-600">
                          <AlertCircle className="h-4 w-4" />
                          <span className="text-xs font-medium">PENDING</span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mb-2 line-clamp-2">{project.description}</p>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span className="bg-purple-100 text-purple-700 px-2 py-1 rounded">
                          {project.type === 'major' ? 'Major Project' : 'Minor Project'}
                        </span>
                        <span>Deadline: {formatDeadline(project.deadline)}</span>
                      </div>
                    </div>) : <div className="text-center py-6 text-gray-500">
                    <FileText className="h-12 w-12 mx-auto mb-3 opacity-20" />
                    <p>No pending projects</p>
                  </div>}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* My Achievements - Updated to match Achievement page */}
        
      </div>
    </DashboardLayout>;
};
export default Dashboard;
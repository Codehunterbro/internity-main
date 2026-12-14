
import { supabase } from "@/integrations/supabase/client";

// Use a Map to track ongoing updates per lesson to prevent concurrent updates
const updateInProgress = new Map<string, boolean>();

export async function updateLessonProgress(
  userId: string, 
  lessonId: string, 
  courseId: string, 
  status: 'not_started' | 'in_progress' | 'completed'
) {
  // Create a unique key for this lesson update
  const updateKey = `${userId}-${lessonId}-${courseId}`;
  
  // Check if an update is already in progress for this lesson
  if (updateInProgress.get(updateKey)) {
    console.log('Update already in progress for lesson:', lessonId);
    return { success: false, error: 'Update already in progress', skipUpdate: true };
  }

  // Mark this lesson as being updated
  updateInProgress.set(updateKey, true);

  try {
    console.log('Updating lesson progress:', { userId, lessonId, courseId, status });

    // Check if progress record already exists
    const { data: existingProgress, error: checkError } = await supabase
      .from('lesson_progress')
      .select('id, status')
      .eq('user_id', userId)
      .eq('lesson_id', lessonId)
      .eq('course_id', courseId)
      .maybeSingle();

    if (checkError) {
      console.error('Error checking existing progress:', checkError);
      return { success: false, error: checkError };
    }

    // Track if this is the first completion
    const isFirstCompletion = status === 'completed' && 
      (!existingProgress || existingProgress.status !== 'completed');

    // If lesson is already completed and we're trying to mark it as completed again, skip
    if (existingProgress && existingProgress.status === 'completed' && status === 'completed') {
      console.log('Lesson already completed, skipping update');
      return { success: true, data: existingProgress, skipUpdate: true, isFirstCompletion: false };
    }

    if (existingProgress) {
      // Only update if the status is actually changing
      if (existingProgress.status === status) {
        console.log('Status unchanged, skipping update');
        return { success: true, data: existingProgress, skipUpdate: true, isFirstCompletion: false };
      }

      // Update existing progress
      const { data, error } = await supabase
        .from('lesson_progress')
        .update({
          status,
          completed_at: status === 'completed' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingProgress.id)
        .select();

      if (error) {
        console.error('Error updating lesson progress:', error);
        return { success: false, error };
      }

      console.log('Lesson progress updated:', data);
      return { success: true, data, isFirstCompletion };
    } else {
      // Create new progress record
      const { data, error } = await supabase
        .from('lesson_progress')
        .insert({
          user_id: userId,
          lesson_id: lessonId,
          course_id: courseId,
          status,
          completed_at: status === 'completed' ? new Date().toISOString() : null
        })
        .select();

      if (error) {
        console.error('Error creating lesson progress:', error);
        return { success: false, error };
      }

      console.log('Lesson progress created:', data);
      return { success: true, data, isFirstCompletion };
    }
  } catch (error) {
    console.error('Error in updateLessonProgress:', error);
    return { success: false, error };
  } finally {
    // Clear the update flag for this lesson
    updateInProgress.delete(updateKey);
  }
}

export async function getLessonProgress(userId: string, lessonId: string, courseId: string) {
  try {
    const { data, error } = await supabase
      .from('lesson_progress')
      .select('*')
      .eq('user_id', userId)
      .eq('lesson_id', lessonId)
      .eq('course_id', courseId)
      .maybeSingle();

    if (error) {
      console.error('Error fetching lesson progress:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error in getLessonProgress:', error);
    return null;
  }
}

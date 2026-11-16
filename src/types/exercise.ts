export interface Exercise {
  id: number;
  code: string;
  name: string;
  description: string | null;
  guide_url: string | null;
  created_at: string;
}

export interface ExerciseCreateRequest {
  code: string;
  name: string;
  description?: string | null;
  guide_url?: string | null;
}

export interface ExerciseUpdateRequest {
  code?: string;
  name?: string;
  description?: string | null;
  guide_url?: string | null;
}

export interface ListExercisesParams {
  skip?: number;
  limit?: number;
}


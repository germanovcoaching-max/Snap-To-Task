import { User, Session } from '@supabase/supabase-js';

export interface UserProfile {
  id: string;
  updated_at?: string;
  trello_api_key?: string;
  trello_api_token?: string;
  trello_board_id?: string;
  trello_board_name?: string;
  trello_list_id?: string;
  trello_list_name?: string;
  asana_pat?: string;
  asana_workspace_gid?: string;
  asana_workspace_name?: string;
  asana_project_gid?: string;
  asana_project_name?: string;
  sync_provider?: 'trello' | 'asana';
  timezone?: string;
  custom_prompt_add_on?: string;
}

export interface AppContextType {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  setProfile: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  isLoading: boolean;
}

export interface TaskData {
  title: string;
  description: string;
  dueDate: string;
  attendees?: string[];
  location?: string;
  videoLink?: string;
}

export interface SubtaskData {
  checklistName: string;
  items: string[];
}

export type TrelloBoard = {
  id: string;
  name: string;
};

export type TrelloList = {
  id: string;
  name: string;
};

export type TrelloLabel = {
  id: string;
  name: string;
  color: string;
};

export type AsanaWorkspace = {
    gid: string;
    name: string;
};

export type AsanaProject = {
    gid: string;
    name: string;
};

export interface CalendarEventData {
  title: string;
  description: string;
  startTime: string;
  endTime: string;
}

export type WizardStatus = 'closed' | 'trello' | 'asana';
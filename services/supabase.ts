import { createClient, Session, User } from '@supabase/supabase-js';
import { UserProfile } from '../types';

const supabaseUrl = 'https://lhyhtxpldbyqaodnnabc.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxoeWh0eHBsZGJ5cWFvZG5uYWJjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTU0NDMwODIsImV4cCI6MjA3MTAxOTA4Mn0.ShHq6w5ElGfUyljGFyoKsIw-ISC45NkaTd13g2EugDs';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function getProfile(user: User): Promise<UserProfile | null> {
    try {
        let { data, error, status } = await supabase
            .from('profiles')
            .select(`*`)
            .eq('id', user.id)
            .single();

        if (error && status !== 406) {
            throw error;
        }

        if (data) {
            return data as UserProfile;
        } else {
            // Profile doesn't exist, create it
            const { error: insertError } = await supabase.from('profiles').insert({ 
                id: user.id, 
                updated_at: new Date(),
                sync_provider: 'trello' // default
            });
            if (insertError) throw insertError;

            // Re-fetch the newly created profile
            const { data: newData } = await supabase
                .from('profiles')
                .select(`*`)
                .eq('id', user.id)
                .single();
            return newData as UserProfile;
        }
    } catch (error) {
        console.error('Error getting profile:', error instanceof Error ? error.message : error);
        return null;
    }
}

export async function updateProfile(userId: string, updates: Partial<UserProfile>): Promise<{data: UserProfile | null, error: any}> {
    try {
        const { error } = await supabase.from('profiles').upsert({
            id: userId,
            ...updates,
            updated_at: new Date(),
        });

        if (error) {
            throw error;
        }

        // Fetch the updated profile to return it
        const { data, error: fetchError } = await supabase.from('profiles').select('*').eq('id', userId).single();
        if(fetchError) throw fetchError;
        
        return { data: data as UserProfile, error: null };
    } catch (error) {
        console.error('Error updating profile:', (error as any)?.message || 'An unknown error occurred');
        return { data: null, error };
    }
}
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { notifyNewPost } from "./useSendNotification";

type Post = Tables<"posts">;
type PostInsert = TablesInsert<"posts">;
type PostUpdate = TablesUpdate<"posts">;

export const usePosts = () => {
  const queryClient = useQueryClient();

  const { data: posts = [], isLoading, error } = useQuery({
    queryKey: ["posts"],
    queryFn: async () => {
      // Fetch posts
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("is_published", true)
        .order("is_pinned", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      
      // Get unique author IDs
      const authorIds = [...new Set((data || []).map(p => p.author_id).filter(Boolean))] as string[];
      
      // Fetch author profiles, roles, and clinic associations
      let profilesMap: Record<string, { first_name: string | null; last_name: string | null }> = {};
      let rolesMap: Record<string, string> = {};
      let clinicsMap: Record<string, string> = {};
      
      if (authorIds.length > 0) {
        const [profilesRes, rolesRes, clinicAssocRes] = await Promise.all([
          supabase.from("profiles").select("id, first_name, last_name").in("id", authorIds),
          supabase.from("user_roles").select("user_id, role").in("user_id", authorIds),
          supabase
            .from("user_clinic_associations")
            .select("user_id, clinic:clinics(name)")
            .in("user_id", authorIds)
        ]);
        
        profilesMap = (profilesRes.data || []).reduce((acc, p) => {
          acc[p.id] = { first_name: p.first_name, last_name: p.last_name };
          return acc;
        }, {} as Record<string, { first_name: string | null; last_name: string | null }>);
        
        rolesMap = (rolesRes.data || []).reduce((acc, r) => {
          acc[r.user_id] = r.role;
          return acc;
        }, {} as Record<string, string>);

        clinicsMap = (clinicAssocRes.data || []).reduce((acc, r) => {
          if (!acc[r.user_id] && r.clinic) {
            acc[r.user_id] = (r.clinic as any).name || '';
          }
          return acc;
        }, {} as Record<string, string>);
      }
      
      // Combine data
      return (data || []).map(post => ({
        ...post,
        author: post.author_id ? profilesMap[post.author_id] || null : null,
        author_role: post.author_id ? rolesMap[post.author_id] || null : null,
        author_clinic: post.author_id ? clinicsMap[post.author_id] || null : null
      }));
    },
  });

  const addPost = useMutation({
    mutationFn: async (newPost: PostInsert & { sendNotification?: boolean }) => {
      const { sendNotification, ...postData } = newPost;
      
      const { data, error } = await supabase
        .from("posts")
        .insert(postData)
        .select()
        .single();

      if (error) throw error;
      
      // Send push notification if requested
      if (sendNotification && data) {
        notifyNewPost(data.title).catch(console.error);
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });

  const updatePost = useMutation({
    mutationFn: async ({ id, ...updates }: PostUpdate & { id: string }) => {
      const { data, error } = await supabase
        .from("posts")
        .update(updates)
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });

  const deletePost = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("posts")
        .delete()
        .eq("id", id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });

  const togglePin = useMutation({
    mutationFn: async ({ id, is_pinned }: { id: string; is_pinned: boolean }) => {
      const { data, error } = await supabase
        .from("posts")
        .update({ is_pinned })
        .eq("id", id)
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });

  return {
    posts,
    isLoading,
    error,
    addPost,
    updatePost,
    deletePost,
    togglePin,
  };
};

// Upload media to posts-media bucket
export const uploadPostMedia = async (file: File, type: "image" | "video") => {
  const ext = file.name.split(".").pop();
  const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
  const path = `${type}s/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from("posts-media")
    .upload(path, file);

  if (uploadError) throw uploadError;

  const { data: urlData } = supabase.storage
    .from("posts-media")
    .getPublicUrl(path);

  return urlData.publicUrl;
};

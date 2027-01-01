'use client';

import { useEffect } from 'react';
import { prepareSignIn } from '@/lib/vendor/supabase/browser';

/** A screen that signs people in: get its code while they type, not on the first press. */
export function useSignInReady() {
  useEffect(() => prepareSignIn(), []);
}

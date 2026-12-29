"use client";

import { useEffect, useState } from "react";
import { Editor } from "@/components/editor";
import { StartScreen } from "@/components/start-screen";
import { useStudio } from "@/lib/store";
import { withTransition } from "@/lib/transition";

export function Studio({ canPublish }: { canPublish: boolean }) {
  const [ready, setReady] = useState(false);
  const [starting, setStarting] = useState(false);
  const hasDraft = useStudio((s) => Boolean(s.config && s.data));

  useEffect(() => {
    void Promise.resolve(useStudio.persist.rehydrate()).finally(() => setReady(true));
  }, []);

  if (!ready) return null;
  if (!hasDraft || starting) return <StartScreen onDone={() => setStarting(false)} />;
  return <Editor canPublish={canPublish} onNew={() => withTransition(() => setStarting(true))} />;
}

"use client";

import { useLayoutEffect, useState } from "react";
import { Editor } from "@/components/editor";
import { StartScreen } from "@/components/start-screen";
import { showStudio } from "@/lib/draft";
import { useStudio } from "@/lib/store";
import { withTransition } from "@/lib/transition";

export function Studio({ canPublish }: { canPublish: boolean }) {
  const [ready, setReady] = useState(false);
  const [starting, setStarting] = useState(false);
  const hasDraft = useStudio((s) => Boolean(s.config && s.data));

  // Reading the draft before the browser paints means that the start screen never flashes in front of it
  useLayoutEffect(() => {
    void Promise.resolve(useStudio.persist.rehydrate()).finally(showStudio);
    setReady(true);
  }, []);

  if (!hasDraft || starting) return <StartScreen ready={ready} onDone={() => setStarting(false)} />;
  return <Editor canPublish={canPublish} onNew={() => withTransition(() => setStarting(true))} />;
}

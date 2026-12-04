import { useEffect, useState } from "react";

import { readDemoRecords, writeDemoRecords, type DemoRecord } from "@/lib/bantuantrace";

export function useDemoRecords() {
  const [records, setRecords] = useState<DemoRecord[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setRecords(readDemoRecords());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) writeDemoRecords(records);
  }, [records, hydrated]);

  return { records, setRecords, hydrated };
}
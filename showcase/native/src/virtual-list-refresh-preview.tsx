import { useEffect, useState } from "react";
import { ListRow } from "@hjmds/react-native/data-display";
import { ScreenLayout } from "@hjmds/react-native/screens";
import { VirtualList } from "@hjmds/react-native/virtual-list";

const rowsOf = (round: number) => Array.from({ length: 200 }, (_, index) => ({ id: String(index), title: `기록 ${index + 1}`, description: `${round}번째로 받은 내용` }));

/** The list owns the scroll of a `scroll="content"` screen, so the list (not the screen) takes the pull. */
export function VirtualListRefreshPreview() {
  const [round, setRound] = useState(1);
  const [refreshing, setRefreshing] = useState(false);
  useEffect(() => {
    if (!refreshing) return;
    const timer = setTimeout(() => { setRound(current => current + 1); setRefreshing(false); }, 1200);
    return () => clearTimeout(timer);
  }, [refreshing]);
  return <ScreenLayout title="기록" scroll="content">
    <VirtualList items={rowsOf(round)} keyExtractor={row => row.id} rowHeight="twoLine" label="기록 목록" refreshLabel="기록 새로 받기"
      refreshing={refreshing} onRefresh={() => setRefreshing(true)} renderItem={row => <ListRow title={row.title} description={row.description} />} />
  </ScreenLayout>;
}

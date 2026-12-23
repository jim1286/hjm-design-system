import { useState } from 'react';
import { ScrollView } from 'react-native';
import { KeyboardAvoiding } from '@hjmds/react-native/keyboard';
import { spacing } from '@hjmds/design-contracts/foundations';
import { Button } from '@hjmds/react-native/actions';
import { PreviewTools, PreviewToolButton } from './preview-tools';
import { Stack, Text } from '@hjmds/react-native/primitives';
import { List, ListRow } from '@hjmds/react-native/data-display';
import { TextField } from '@hjmds/react-native/inputs';
import { EmptyState } from '@hjmds/react-native/feedback';
import { listRowRecipe } from '@hjmds/design-contracts/recipes';
import { ContentTransition } from '@hjmds/react-native/content-transition';
import { initialLiveList, updateLiveList } from '../../shared/live-list';
import { PatternStatus } from './pattern-status';
const rowBlock = listRowRecipe.density.comfortable.paddingVertical;
export function LiveListPreview() {
 const { items, paused, setPaused, message, add, remove, reverse, edit } = useLiveList();
 // The Storybook canvas does not scroll; growing rows need an explicit input-aware host.
 return <KeyboardAvoiding style={{ flex: 1 }}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: spacing.md }}><Stack gap="lg"><Text>기록을 더해도 쓰던 메모는 그대로 남아요.</Text>
  <Button layoutStyle={{ alignSelf: 'flex-start' }} onPress={() => add(1)}>기록 추가</Button>
  <PreviewTools><PreviewToolButton onPress={() => add(3)}>3개 함께 추가</PreviewToolButton>
   <PreviewToolButton disabled={items.length < 2} onPress={reverse}>순서 뒤집기</PreviewToolButton><PreviewToolButton disabled={items.length === 0} onPress={remove}>첫 기록 삭제</PreviewToolButton>
   <PreviewToolButton selected={paused} onPress={() => setPaused(value => !value)}>움직임 멈추기</PreviewToolButton></PreviewTools>
  <PatternStatus>{message}</PatternStatus>
  <ContentTransition stateKey="live-list" animateHeight motion={paused ? 'none' : 'system'}>
   {items.length ? <List label="편집 중인 기록" separator="full">{items.map(item =>
    <ContentTransition key={item.id} stateKey={item.id} enterOnMount={item.arrived} preset="rise" motion={paused ? 'none' : 'system'}>
     <ListRow title={item.title}/>
     {/* ListRow bleeds by its own inset, so its title already sits on the content edge and the memo needs none; the memo
         ends the item, so it brings the row's block padding above the separator and the card edge. */}
     <TextField label={`${item.title} 메모`} value={item.note} onValueChange={value => edit(item.id, value)} layoutStyle={{ marginBottom: rowBlock }}/>
    </ContentTransition>)}</List> : <EmptyState title="기록이 없어요" description="새 기록을 추가해 보세요."/>}
  </ContentTransition>
 </Stack></ScrollView></KeyboardAvoiding>;
}

function useLiveList() {
 const [state, setState] = useState(initialLiveList);
 const [paused, setPaused] = useState(false);
 return { ...state, paused, setPaused,
  add: (count: number) => setState(current => updateLiveList(current, { type: 'add', count })),
  remove: () => setState(current => updateLiveList(current, { type: 'remove' })),
  reverse: () => setState(current => updateLiveList(current, { type: 'reverse' })),
  edit: (id: string, note: string) => setState(current => updateLiveList(current, { type: 'edit', id, note })),
 };
}

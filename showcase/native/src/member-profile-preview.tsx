import { useState, type ReactNode } from "react";
import { Button } from "@hjmds/react-native/actions";
import { ScreenLayout } from "@hjmds/react-native/screens";
import { ProfileSummary } from "@hjmds/react-native/screen-flows";
import { Text } from "@hjmds/react-native/primitives";
import { memberProfileCopy as copy } from "../../shared/member-profile";

// The avatar is the summary's own portrait size (Avatar "large"); a larger one is cut by its frame and loses its border.
// Story navigation uses the selected member identity; consumers supply their actual member route.
export function MemberProfilePreview({ name, avatar, onBack, backLabel = copy.back, self = false }: { /** The signed-in member's own page: nobody follows themselves. */ self?: boolean; name: string; avatar: ReactNode; onBack(): void; backLabel?: string }) {
  const [following, setFollowing] = useState(false), [opened, setOpened] = useState(false);
  return <ScreenLayout title={name} titleVisibility="hidden" exit={{kind:"back",label:backLabel,onPress:onBack}}>
    <ProfileSummary headingLevel={1} name={name} avatar={avatar} stats={copy.stats} actionsLayout="equal"
      {...(self ? {} : { actions: <><Button fullWidth tone={following ? "secondary" : "primary"} onPress={() => setFollowing(value => !value)}>{following ? copy.following : copy.follow}</Button>
        <Button fullWidth tone="secondary" onPress={() => setOpened(true)}>{copy.message}</Button></> })}><Text>{copy.bio}</Text>{opened ? <Text tone="muted">{copy.messageOpened}</Text> : null}</ProfileSummary>
  </ScreenLayout>;
}

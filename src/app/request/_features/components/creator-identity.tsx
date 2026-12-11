import type { ReactElement } from "react";
import { MemberNickname } from "@/app/_features/components/member-nickname";
import { ProfileAvatar } from "@/app/_features/components/profile-avatar";
import type { CreatorPlatform, DirectoryCreator } from "../creator-directory";
import { PlatformMark } from "./platform-mark";

export const CreatorPlatformBadges = ({ platforms }: Readonly<{
  platforms: readonly (Pick<CreatorPlatform, "value" | "imageUrl"> & Readonly<{ id: number | string }>)[];
}>): ReactElement | null => (
  platforms.length > 0 ? (
    <ul aria-label="활동 플랫폼" className="flex flex-wrap gap-1">
      {platforms.map((platform) => (
        <li key={platform.id} className="inline-flex min-w-0 items-center gap-1 wrap-anywhere rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
          <PlatformMark imageUrl={platform.imageUrl} />
          {platform.value}
        </li>
      ))}
    </ul>
  ) : null
);

export const CreatorIdentity = ({
  creator, size,
}: Readonly<{ creator: DirectoryCreator; size: number }>): ReactElement => (
  <div className="flex min-w-0 items-center gap-3">
    <ProfileAvatar src={creator.profileImage} size={size} />
    <div className="min-w-0 space-y-1.5">
      <p className="wrap-anywhere font-bold"><MemberNickname nickname={creator.nickname} role={creator.role} /></p>
      <CreatorPlatformBadges platforms={creator.platformDetails ?? creator.platforms.map((value) => ({ id: value, value }))} />
    </div>
  </div>
);

import type { ReactElement } from "react";
import { MemberNickname } from "@/app/_features/components/member-nickname";
import { ProfileAvatar } from "@/app/_features/components/profile-avatar";
import type { DirectoryCreator } from "../creator-directory";

export const CreatorIdentity = ({
  creator, size,
}: Readonly<{ creator: DirectoryCreator; size: number }>): ReactElement => (
  <div className="flex min-w-0 items-center gap-3">
    <ProfileAvatar src={creator.profileImage} size={size} />
    <div className="min-w-0 space-y-1.5">
      <p className="wrap-anywhere font-bold"><MemberNickname nickname={creator.nickname} role={creator.role} /></p>
      {creator.platforms.length > 0 && (
        <ul aria-label="활동 플랫폼" className="flex flex-wrap gap-1">
          {creator.platforms.map((platform) => (
            <li key={platform} className="wrap-anywhere rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
              {platform}
            </li>
          ))}
        </ul>
      )}
    </div>
  </div>
);

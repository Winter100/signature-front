import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactElement,
} from 'react';
import { MemberNickname } from '@/app/_features/components/member-nickname';
import { ProfileAvatar } from '@/app/_features/components/profile-avatar';
import { useMemberRequest } from '@/app/_features/hooks/member-request';
import {
  memberQueryKey,
  useAuthSession,
  type SimpleMember,
} from '@/app/_features/providers/auth-provider';
import { creatorDirectoryKey } from '@/app/request/_features/creator-directory';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type IssuedUpload = Readonly<{
  key: string;
  uploadUrl: string;
  headers: Record<string, string>;
  expiresAt: string;
}>;

type ProfileDraft = Readonly<{ nickname: string; image: File | null }>;

const imageTypes: readonly string[] = ['image/png', 'image/jpeg'];
const maxImageBytes: number = 5 * 1024 * 1024;
const maxNicknameLength: number = 255;

export const ProfileEditor = ({
  member,
}: Readonly<{ member: SimpleMember }>): ReactElement => {
  const { updateMember } = useAuthSession();
  const memberRequest = useMemberRequest();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<boolean>(false);
  const [nickname, setNickname] = useState<string>(member.nickname);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const verified = useRef<Readonly<{
    file: File;
    key: string;
    expiresAt: string;
  }> | null>(null);

  useEffect((): (() => void) | undefined => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  const save = useMutation({
    mutationFn: async (draft: ProfileDraft): Promise<void> => {
      let profileImageKey: string | null = null;
      if (draft.image) {
        const previous = verified.current;
        if (
          previous?.file === draft.image &&
          Date.parse(previous.expiresAt) > Date.now()
        ) {
          profileImageKey = previous.key;
        } else {
          let uploadStage: 'issue' | 'transfer' | 'complete' = 'issue';
          let transferStatus: number | undefined;
          try {
            const { data } = await memberRequest<IssuedUpload>({
              method: 'POST',
              url: '/api/v1/storage/uploads',
              data: {
                purpose: 'PROFILE',
                contentType: draft.image.type,
                contentLength: draft.image.size,
              },
            });
            uploadStage = 'transfer';
            const upload: Response = await fetch(data.uploadUrl, {
              method: 'PUT',
              headers: data.headers,
              body: draft.image,
              credentials: 'omit',
              signal: AbortSignal.timeout(60_000),
            });
            transferStatus = upload.status;
            if (!upload.ok) throw new Error('R2 upload failed');

            uploadStage = 'complete';
            await memberRequest<{ key: string }>({
              method: 'POST',
              url: `/api/v1/storage/uploads/${data.key}/complete`,
            });
            verified.current = {
              file: draft.image,
              key: data.key,
              expiresAt: data.expiresAt,
            };
            profileImageKey = data.key;
          } catch (error: unknown) {
            if (isAxiosError(error) && error.response?.status === 404) {
              throw new Error(
                uploadStage === 'issue'
                  ? '서버에서 이미지 업로드 API를 찾을 수 없습니다. 백엔드 버전과 R2 설정을 확인해 주세요.'
                  : '서버에서 이미지 업로드 완료 요청을 처리할 수 없습니다. 다시 시도해 주세요.',
              );
            }
            if (uploadStage === 'transfer') {
              const status: string = transferStatus
                ? ` (HTTP ${transferStatus})`
                : '';
              throw new Error(
                `이미지 저장소에 파일을 전송하지 못했습니다${status}.`,
                { cause: error },
              );
            }
            throw new Error(
              '프로필 이미지를 업로드하지 못했습니다. 다시 시도해 주세요.',
            );
          }
        }
      }

      try {
        const { data, session } = await memberRequest<SimpleMember>({
          method: 'PUT',
          url: '/api/v1/member/profile',
          data: { nickname: draft.nickname, profileImageKey },
        });
        updateMember(session, data);
        void queryClient.invalidateQueries({
          queryKey: [...memberQueryKey, 'profile', data.id],
        });
        if (data.role === 'CREATOR') {
          void queryClient.invalidateQueries({ queryKey: creatorDirectoryKey });
        }
      } catch (error: unknown) {
        if (isAxiosError<{ detail?: string }>(error)) {
          const status: number | undefined = error.response?.status;
          if (status === 409) {
            const detail: string | undefined = error.response?.data?.detail;
            throw new Error(
              detail ||
                (profileImageKey
                  ? '닉네임을 사용할 수 없거나 이미지 변경이 충돌했습니다.'
                  : '이미 사용 중인 닉네임입니다.'),
            );
          }
          if (profileImageKey && (status === 404 || status === 410)) {
            verified.current = null;
            throw new Error('이미지 업로드를 다시 진행해 주세요.');
          }
        }
        throw new Error('프로필을 저장하지 못했습니다. 다시 시도해 주세요.');
      }
    },
    onSuccess: () => {
      clearImage();
      setEditing(false);
    },
  });

  const clearImage = (): void => {
    verified.current = null;
    setImage(null);
    setPreview(null);
    setImageError(null);
  };

  const selectImage = (event: ChangeEvent<HTMLInputElement>): void => {
    const file: File | undefined = event.currentTarget.files?.[0];
    if (!file) return;
    save.reset();
    clearImage();
    if (
      imageTypes.includes(file.type) &&
      file.size > 0 &&
      file.size <= maxImageBytes
    ) {
      setImage(file);
      setPreview(URL.createObjectURL(file));
      return;
    }
    event.currentTarget.value = '';
    setImageError('5 MiB 이하의 PNG 또는 JPEG 이미지를 선택해 주세요.');
  };

  const canSave: boolean =
    Boolean(nickname.trim()) &&
    !imageError &&
    (nickname.trim() !== member.nickname || image !== null) &&
    !save.isPending;

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (canSave) save.mutate({ nickname: nickname.trim(), image });
  };

  return (
    <Card className='gap-4'>
      <div className='flex items-center gap-3'>
        <ProfileAvatar src={preview ?? member.profileImage} size={64} />
        <p className='min-w-0 wrap-anywhere font-bold'><MemberNickname nickname={member.nickname} role={member.role} /></p>
        {!editing && (
          <Button
            type='button'
            variant='outline'
            className='ml-auto'
            onClick={() => {
              save.reset();
              setNickname(member.nickname);
              setEditing(true);
            }}
          >
            프로필 수정
          </Button>
        )}
      </div>
      {editing && (
        <form onSubmit={submit} aria-label='프로필 수정' className='space-y-4'>
          <div className='space-y-2'>
            <Label htmlFor='profile-image'>프로필 이미지</Label>
            <Input
              id='profile-image'
              type='file'
              accept={imageTypes.join(',')}
              aria-invalid={Boolean(imageError)}
              aria-describedby='profile-image-hint'
              disabled={save.isPending}
              onChange={selectImage}
            />
            <p
              id='profile-image-hint'
              className='text-xs text-muted-foreground'
            >
              PNG 또는 JPEG · 최대 5 MiB
            </p>
            {imageError && (
              <p role='alert' className='text-sm text-destructive'>
                {imageError}
              </p>
            )}
          </div>
          <div className='space-y-2'>
            <Label htmlFor='profile-nickname'>닉네임</Label>
            <Input
              id='profile-nickname'
              value={nickname}
              required
              maxLength={maxNicknameLength}
              disabled={save.isPending}
              onChange={(event: ChangeEvent<HTMLInputElement>): void => {
                save.reset();
                setNickname(event.currentTarget.value);
              }}
            />
          </div>
          {save.isError && (
            <p role='alert' className='text-sm text-destructive'>
              {save.error.message}
            </p>
          )}
          <div className='flex flex-wrap justify-end gap-2 border-t border-border pt-3'>
            <Button
              type='button'
              variant='outline'
              disabled={save.isPending}
              onClick={() => {
                clearImage();
                save.reset();
                setEditing(false);
              }}
            >
              취소
            </Button>
            <Button type='submit' disabled={!canSave}>
              {save.isPending ? '저장 중…' : '저장'}
            </Button>
          </div>
        </form>
      )}
      {save.isSuccess && (
        <p role='status' className='text-sm text-primary'>
          프로필을 저장했습니다.
        </p>
      )}
    </Card>
  );
};

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { ImagePlus, PencilLine } from 'lucide-react';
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
  activitySummaryQueryKey,
  memberQueryKey,
  useAuthSession,
  type SimpleMember,
} from '@/app/_features/providers/auth-provider';
import { uploadImage } from '@/app/_features/upload-image';
import { creatorDirectoryKey } from '@/app/request/_features/creator-directory';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type ProfileDraft = Readonly<{ nickname?: string; image: File | null }>;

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
  const imageInput = useRef<HTMLInputElement>(null);
  const submitting = useRef<boolean>(false);
  const canEditNickname: boolean = member.role !== 'CREATOR';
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
          try {
            const upload = await uploadImage(draft.image, 'PROFILE', memberRequest);
            verified.current = { file: draft.image, ...upload };
            profileImageKey = upload.key;
          } catch (error: unknown) {
            if (isAxiosError(error)) {
              const status: number | undefined = error.response?.status;
              if (status === 404 || status === 503) {
                throw new Error('서버에서 이미지 업로드를 처리할 수 없습니다. 잠시 후 다시 시도해 주세요.', { cause: error });
              }
            }
            throw new Error('프로필 이미지를 업로드하지 못했습니다. 다시 시도해 주세요.', { cause: error });
          }
        }
      }

      try {
        const { data, session } = await memberRequest<SimpleMember>({
          method: 'PUT',
          url: '/api/v1/member/profile',
          data: { nickname: draft.nickname ?? member.nickname, profileImageKey },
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
          if (status === 403 && draft.nickname !== undefined) {
            throw new Error('닉네임을 변경할 수 없습니다. 새로고침 후 다시 시도해 주세요.');
          }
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
      void queryClient.invalidateQueries({ queryKey: activitySummaryQueryKey });
      clearImage();
      setEditing(false);
    },
    onSettled: (): void => {
      submitting.current = false;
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
    setImageError('5 MB 이하의 PNG 또는 JPEG 이미지를 선택해 주세요.');
  };

  const canSave: boolean =
    !imageError &&
    (canEditNickname
      ? Boolean(nickname.trim()) && (nickname.trim() !== member.nickname || image !== null)
      : image !== null) &&
    !save.isPending;

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!canSave || submitting.current) return;
    submitting.current = true;
    save.mutate({ ...(canEditNickname ? { nickname: nickname.trim() } : {}), image });
  };

  return (
    <Card className={editing ? 'bg-background p-4 sm:p-5' : 'bg-primary/5 p-4 sm:p-5'}>
      {!editing && (
        <div className='flex flex-wrap items-center gap-3 sm:gap-4'>
          <div className='flex min-w-0 flex-1 items-center gap-3 sm:gap-4'>
            <ProfileAvatar src={member.profileImage} size={64} />
            <div className='min-w-0 space-y-1'>
              <h3 className='text-xs font-medium text-muted-foreground'>프로필</h3>
              <MemberNickname
                nickname={member.nickname}
                role={member.role}
                className='justify-start text-base font-semibold sm:text-lg'
              />
            </div>
          </div>
          <Button
            type='button'
            variant='outline'
            className='ml-auto h-9 min-h-9 gap-1.5 bg-background px-3 text-sm sm:px-3'
            onClick={() => {
              save.reset();
              setNickname(member.nickname);
              setEditing(true);
            }}
          >
            <PencilLine aria-hidden='true' className='size-3.5' /> 프로필 수정
          </Button>
        </div>
      )}
      {editing && (
        <form onSubmit={submit} aria-label='프로필 수정' aria-busy={save.isPending} className='space-y-4'>
          <h3 className='text-base font-semibold'>프로필 수정</h3>
          <div className='grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-2 rounded-xl border border-border bg-card p-3 sm:gap-x-5 sm:p-4'>
            <div className='grid justify-items-center gap-2'>
              <ProfileAvatar src={preview ?? member.profileImage} size={64} />
              <Button
                type='button'
                variant='outline'
                size='sm'
                aria-describedby='profile-image-hint'
                disabled={save.isPending}
                onClick={() => imageInput.current?.click()}
              >
                <ImagePlus aria-hidden='true' className='size-3.5' /> 이미지 변경
              </Button>
            </div>
            <div className='min-w-0 max-w-56 pt-1'>
              {canEditNickname ? (
                <div className='space-y-2'>
                  <Label htmlFor='profile-nickname'>닉네임</Label>
                  <Input
                    id='profile-nickname'
                    className='min-w-0'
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
              ) : (
                <div className='space-y-1'>
                  <div className='flex items-center gap-1.5'>
                    <p className='text-sm font-medium'>닉네임</p>
                    <div className='group relative'>
                      <button
                        type='button'
                        aria-label='닉네임 변경 제한 안내'
                        aria-describedby='profile-nickname-hint'
                        className='grid size-5 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring'
                      >
                        <span aria-hidden='true'>!</span>
                      </button>
                      <div
                        id='profile-nickname-hint'
                        role='tooltip'
                        className='invisible absolute right-0 top-full z-10 w-40 pt-2 group-hover:visible group-focus-within:visible'
                      >
                        <p className='rounded-lg border border-border bg-popover px-3 py-2 text-xs leading-relaxed text-popover-foreground shadow-md'>
                          승인된 크리에이터 닉네임은 변경할 수 없습니다.
                        </p>
                      </div>
                    </div>
                  </div>
                  <MemberNickname
                    nickname={member.nickname}
                    role={member.role}
                    className='justify-start text-sm font-semibold'
                  />
                </div>
              )}
            </div>
            <p id='profile-image-hint' className='col-span-2 text-xs text-muted-foreground'>
              PNG 또는 JPEG · 최대 5 MB
            </p>
            <input
              ref={imageInput}
              hidden
              type='file'
              accept={imageTypes.join(',')}
              disabled={save.isPending}
              onChange={selectImage}
            />
            {imageError && (
              <p role='alert' className='col-span-2 text-sm text-destructive'>
                {imageError}
              </p>
            )}
          </div>
          {save.isError && (
            <p role='alert' className='text-sm text-destructive'>
              {save.error.message}
            </p>
          )}
          <div className='flex flex-wrap justify-end gap-2'>
            <Button
              type='button'
              variant='outline'
              className='h-9 min-h-9 px-4 text-sm sm:px-4'
              disabled={save.isPending}
              onClick={() => {
                clearImage();
                save.reset();
                setEditing(false);
              }}
            >
              취소
            </Button>
            <Button type='submit' className='h-9 min-h-9 px-4 text-sm sm:px-4' disabled={!canSave}>
              {save.isPending ? '저장 중…' : '저장'}
            </Button>
          </div>
        </form>
      )}
      {save.isSuccess && (
        <p role='status' className='mt-3 text-sm text-primary'>
          프로필을 저장했습니다.
        </p>
      )}
    </Card>
  );
};

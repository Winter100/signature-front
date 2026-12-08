import { useRef, useState, type FormEvent } from 'react';

export const CREATOR_APPLICATION_URL = '/api/v1/member/creator';

export type CreatorApplicationRequest = Readonly<{
  name: string;
  homepage: string;
  email?: string;
}>;

type ApplicationField = 'creatorName' | 'channelUrl' | 'contactEmail';
type ApplicationErrors = Partial<Record<ApplicationField, string>>;

type CreatorRequestForm = Readonly<{
  nameInput: React.RefObject<HTMLInputElement | null>;
  urlInput: React.RefObject<HTMLInputElement | null>;
  emailInput: React.RefObject<HTMLInputElement | null>;
  errors: ApplicationErrors;
  editField: (field: ApplicationField) => void;
  submit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}>;

export const useCreatorRequest = (
  apply: (request: CreatorApplicationRequest) => Promise<void>,
): CreatorRequestForm => {
  const nameInput = useRef<HTMLInputElement>(null);
  const urlInput = useRef<HTMLInputElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const [errors, setErrors] = useState<ApplicationErrors>({});
  const submitting = useRef<boolean>(false);

  const editField = (field: ApplicationField): void => {
    setErrors((current: ApplicationErrors) => ({
      ...current,
      [field]: undefined,
    }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (submitting.current) return;

    const name: string = nameInput.current?.value.trim() ?? '';
    const url: string = urlInput.current?.value.trim() ?? '';
    const email: string = emailInput.current?.value.trim() ?? '';
    const nextErrors: ApplicationErrors = {};

    if (!name) nextErrors.creatorName = '크리에이터 이름을 입력해 주세요.';
    if (!url) nextErrors.channelUrl = '대표 주소를 입력해 주세요.';
    else if (!isChannelUrl(url))
      nextErrors.channelUrl =
        'http:// 또는 https://로 시작하는 올바른 주소를 입력해 주세요.';

    if (emailInput.current?.validity.typeMismatch)
      nextErrors.contactEmail = '올바른 이메일 주소를 입력해 주세요.';

    setErrors(nextErrors);
    if (nextErrors.creatorName) nameInput.current?.focus();
    else if (nextErrors.channelUrl) urlInput.current?.focus();
    else if (nextErrors.contactEmail) emailInput.current?.focus();
    if (Object.keys(nextErrors).length > 0) return;

    submitting.current = true;
    try {
      await apply({ name, homepage: url, ...(email ? { email } : {}) });
    } finally {
      submitting.current = false;
    }
  };

  return {
    errors,
    submit,
    editField,
    nameInput,
    urlInput,
    emailInput,
  };
};

const isChannelUrl = (value: string): boolean => {
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    const url: URL = new URL(value);
    return Boolean(url.hostname && !url.username && !url.password);
  } catch {
    return false;
  }
};

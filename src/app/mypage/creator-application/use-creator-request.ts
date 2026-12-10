import { useRef, useState, type FormEvent } from 'react';

export const CREATOR_APPLICATION_URL = '/api/v1/member/creator';
export const maxCreatorNameLength: number = 255;
export const maxIntroductionLength: number = 500;

export type CreatorApplicationRequest = Readonly<{
  name: string;
  homepage: string;
  email?: string;
  introduction?: string;
}>;

type ApplicationField = 'creatorName' | 'channelUrl' | 'contactEmail' | 'introduction';
type ApplicationErrors = Partial<Record<ApplicationField, string | true>>;

type CreatorRequestForm = Readonly<{
  nameInput: React.RefObject<HTMLInputElement | null>;
  urlInput: React.RefObject<HTMLInputElement | null>;
  emailInput: React.RefObject<HTMLInputElement | null>;
  introductionInput: React.RefObject<HTMLTextAreaElement | null>;
  errors: ApplicationErrors;
  editField: (field: ApplicationField) => void;
  submit: (event: FormEvent<HTMLFormElement>) => void;
}>;

export const useCreatorRequest = (
  prepare: (request: CreatorApplicationRequest) => void,
): CreatorRequestForm => {
  const nameInput = useRef<HTMLInputElement>(null);
  const urlInput = useRef<HTMLInputElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const introductionInput = useRef<HTMLTextAreaElement>(null);
  const [errors, setErrors] = useState<ApplicationErrors>({});

  const editField = (field: ApplicationField): void => {
    setErrors((current: ApplicationErrors) => ({
      ...current,
      [field]: undefined,
    }));
  };

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();

    const name: string = nameInput.current?.value.trim() ?? '';
    const url: string = urlInput.current?.value.trim() ?? '';
    const email: string = emailInput.current?.value.trim() ?? '';
    const introduction: string = introductionInput.current?.value ?? '';
    const nextErrors: ApplicationErrors = {};

    if (!name) nextErrors.creatorName = true;
    else if (name.length > maxCreatorNameLength)
      nextErrors.creatorName = '크리에이터 이름은 255자 이하로 입력해 주세요.';
    if (!url) nextErrors.channelUrl = true;
    else if (!isChannelUrl(url))
      nextErrors.channelUrl =
        'http:// 또는 https://로 시작하는 올바른 주소를 입력해 주세요.';

    if (emailInput.current?.validity.typeMismatch)
      nextErrors.contactEmail = '올바른 이메일 주소를 입력해 주세요.';
    if (introduction.length > maxIntroductionLength)
      nextErrors.introduction = '크리에이터 소개는 500자 이하로 입력해 주세요.';

    setErrors(nextErrors);
    if (nextErrors.creatorName) nameInput.current?.focus();
    else if (nextErrors.channelUrl) urlInput.current?.focus();
    else if (nextErrors.contactEmail) emailInput.current?.focus();
    else if (nextErrors.introduction) introductionInput.current?.focus();
    if (Object.keys(nextErrors).length > 0) return;

    const trimmed: string = introduction.trim();
    prepare({ name, homepage: url, ...(email && { email }), ...(trimmed && { introduction: trimmed }) });
  };

  return {
    errors,
    submit,
    editField,
    nameInput,
    urlInput,
    emailInput,
    introductionInput,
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

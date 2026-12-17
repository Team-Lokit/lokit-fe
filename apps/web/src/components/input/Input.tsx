'use client';

import { ChangeEvent } from 'react';
import * as S from './Input.styles';
import { DEFAULT_MAX_LENGTH, INPUT_TYPE, InputType } from './Input.constants';

interface InputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'onChange' | 'type'
> {
  /** 인풋 타입 */
  type?: InputType;
  /** 인풋 값 */
  value: string;
  /** onChange 핸들러 */
  onChange: (value: string) => void;
  /** 최대 글자 수 */
  max?: number;
  /** 에러 메시지 (값이 있으면 에러 상태로 표시) */
  errorMessage?: string;
  /** 글자 수 표시 여부 */
  showCharCount?: boolean;
}

const Input = ({
  type = INPUT_TYPE.INPUT,
  value,
  onChange,
  max = DEFAULT_MAX_LENGTH,
  errorMessage,
  showCharCount = true,
  ...rest
}: InputProps) => {
  const isError = !!errorMessage;
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    // 이미 max를 넘는 값(예: 제한이 줄기 전에 저장된 값)이어도 지우는 건 허용한다
    if (newValue.length <= max || newValue.length < value.length) {
      onChange(newValue);
    }
  };

  const handleReset = () => {
    onChange('');
  };

  return (
    <S.Container>
      <S.InputWrapper isError={isError}>
        {type === INPUT_TYPE.SEARCH && (
          <S.SearchIconWrapper>
            <S.SearchIcon />
          </S.SearchIconWrapper>
        )}
        <S.StyledInput {...rest} type="text" value={value} onChange={handleChange} />
        {showCharCount && (
          <S.CharCount>
            {value.length}/{max}
          </S.CharCount>
        )}
        {value.length > 0 && (
          <S.ResetButton onClick={handleReset} type="button">
            <S.ResetIcon />
          </S.ResetButton>
        )}
      </S.InputWrapper>
      {isError && <S.ErrorMessage>{errorMessage}</S.ErrorMessage>}
    </S.Container>
  );
};

export default Input;

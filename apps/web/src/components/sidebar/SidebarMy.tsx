import styled from '@emotion/styled';
import HeartSmallIcon from '@/assets/images/heartSmall.svg';
import DefaultProfileIcon from '@/assets/images/defaultProfile.svg';

interface SidebarMyProps {
  /** 비로그인이면 기본 프로필과 '로그인을 해주세요'를 보여준다 */
  isLoggedIn?: boolean;
  nickname: string;
  dDay: number;
  profileImageUrl?: string;
  onClick: () => void;
}

const SidebarMy = ({
  isLoggedIn = true,
  nickname,
  dDay,
  profileImageUrl,
  onClick,
}: SidebarMyProps) => {
  if (!isLoggedIn) {
    return (
      <Container onClick={onClick}>
        <ProfileCircle>
          <DefaultProfileIcon />
        </ProfileCircle>
        <Nickname>로그인을 해주세요</Nickname>
      </Container>
    );
  }

  return (
    <Container onClick={onClick}>
      <ProfileCircle>
        {profileImageUrl ? (
          <ProfileImage src={profileImageUrl} alt={nickname} />
        ) : (
          <DefaultProfileIcon />
        )}
      </ProfileCircle>
      <InfoGroup>
        <Nickname>{nickname}</Nickname>
        <DdayBadge>
          <HeartSmallIconWrapper>
            <HeartSmallIcon />
          </HeartSmallIconWrapper>
          <DdayText>{dDay}일</DdayText>
        </DdayBadge>
      </InfoGroup>
    </Container>
  );
};

export default SidebarMy;

const Container = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-radius: 12px;
  cursor: pointer;

  &:hover {
    background-color: ${({ theme }) => theme.colors.blueWhiteOpacity.bg8};
  }
`;

const ProfileCircle = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 999px;
  flex-shrink: 0;
  background-color: ${({ theme }) => theme.colors.blueWhiteOpacity.bg8};
  backdrop-filter: ${({ theme }) => theme.effects.backdropBlur[25]};
  border: 1px solid ${({ theme }) => theme.colors.blueWhiteOpacity.border10};
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
`;

const ProfileImage = styled.img`
  width: 36px;
  height: 36px;
  border-radius: 999px;
  object-fit: cover;
`;

const InfoGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  /* 내용이 길면 닉네임이 줄어들며 말줄임되도록 (기본 min-width: auto면 줄어들지 않는다) */
  min-width: 0;
`;

const Nickname = styled.span`
  min-width: 0;
  ${({ theme }) => theme.typography.body16Medium};
  color: ${({ theme }) => theme.colors.grayScale[100]};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const DdayBadge = styled.div`
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: 6px;
  padding: 2px 8px;
  border-radius: 8px;
  background-color: ${({ theme }) => theme.colors.blueWhiteOpacity.bg8};
`;

const HeartSmallIconWrapper = styled.div`
  width: 12px;
  height: 12px;
  flex-shrink: 0;
  color: ${({ theme }) => theme.colors.grayScale[400]};
`;

const DdayText = styled.span`
  ${({ theme }) => theme.typography.body15Medium};
  color: ${({ theme }) => theme.colors.grayScale[300]};
  white-space: nowrap;
`;

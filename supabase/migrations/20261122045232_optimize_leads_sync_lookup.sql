-- 공공데이터 동기화는 mgt_no를 여러 묶음으로 조회해 기존 리드를 판별한다.
-- leads가 커진 상태에서 mgt_no 인덱스가 없으면 묶음마다 전체 테이블을 읽어
-- statement timeout(57014)이 반복되므로 부분 인덱스로 조회 범위를 제한한다.
--
-- 운영 적용 시 쓰기 잠금을 최소화하기 위해 SQL Editor/psql에서 단독 실행한다.
-- CONCURRENTLY는 트랜잭션 블록 안에서 실행할 수 없다.

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_leads_mgt_no
  ON public.leads (mgt_no)
  WHERE mgt_no IS NOT NULL;

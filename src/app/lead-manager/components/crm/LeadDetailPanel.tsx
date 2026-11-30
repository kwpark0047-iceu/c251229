'use client';

/**
 * 리드 상세 패널 (CRM 기능 통합)
 */

import React, { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Phone,
  Mail,
  MapPin,
  Train,
  Calendar,
  FileText,
  Clock,
  ChevronRight,
  Plus,
  Send,
  Download,
  MoreVertical,
  User,
  Tag,
  Check,
  Sparkles,
  DollarSign,
} from 'lucide-react';
import SmartAdMatcherModal from './SmartAdMatcherModal';
import {
  LeadWithCRM,
  AdInventory,
  CallLog,
  Proposal,
  ProposalStatus,
  CALL_OUTCOME_LABELS,
  CALL_OUTCOME_COLORS,
  STATUS_LABELS,
  STATUS_COLORS,
  PROPOSAL_STATUS_LABELS,
  PROPOSAL_STATUS_COLORS,
  AD_TYPE_LABELS,
} from '../../types';
import { getLeadWithCRM, generateTelLink } from '../../crm-service';
import { findInventoryForLead } from '../../inventory-service';
import { downloadProposalPDF, updateProposal, logProposalAccess } from '../../proposal-service';
import { getCurrentUser, getOrganizationId, UserInfo } from '../../auth-service';
import { formatDistance } from '../../utils';
import ProgressChecklist from './ProgressChecklist';
import CallLogModal from './CallLogModal';
import ProposalForm from '../ProposalForm';
import StationInfoModal from '../StationInfoModal';
import { getFloorPlansForStation } from '../../inventory-service';
import { FloorPlan } from '../../types';
import { getCardClass } from '../../utils/design-tokens';
import StationFloorPlans from './StationFloorPlans';
import SendEmailModal from './SendEmailModal';
import ActivityTimeline from './ActivityTimeline';
import { sendProposalEmail } from '../../proposal-service';
import { toast } from 'sonner';

interface LeadDetailPanelProps {
  leadId: string;
  onClose: () => void;
  onStatusChange?: () => void;
}

export function DetailPanelPortal({ children }: { children: React.ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}

export default function LeadDetailPanel({
  leadId,
  onClose,
  onStatusChange,
}: LeadDetailPanelProps) {
  const [lead, setLead] = useState<LeadWithCRM | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'info' | 'calls' | 'proposals' | 'activity'>('info');
  const [showCallModal, setShowCallModal] = useState(false);
  const [showProposalForm, setShowProposalForm] = useState(false);
  const [showStationInfo, setShowStationInfo] = useState(false);
  const [inventoryCount, setInventoryCount] = useState(0);
  const [floorPlans, setFloorPlans] = useState<FloorPlan[]>([]);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedProposal, setSelectedProposal] = useState<Proposal | null>(null);
  const [inventory, setInventory] = useState<AdInventory[]>([]);
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null);
  const [showSmartMatcher, setShowSmartMatcher] = useState(false);

  useEffect(() => {
    getCurrentUser().then(user => setCurrentUser(user));
  }, []);

  const loadLead = useCallback(async () => {
    setLoading(true);
    const data = await getLeadWithCRM(leadId);
    setLead(data);

    // 인근 광고매체 수 및 도면 조회 병렬 처리
    if (data) {
      const inventoryPromise = findInventoryForLead(data);
      const plansPromise = data.nearestStation
        ? getFloorPlansForStation(data.nearestStation)
        : Promise.resolve([]);

      const [inventoryData, plans] = await Promise.all([inventoryPromise, plansPromise]);

      setInventory(inventoryData);
      setInventoryCount(inventoryData.length);
      setFloorPlans(plans);
    }

    setLoading(false);
  }, [leadId]);

  useEffect(() => {
     
    loadLead();
  }, [loadLead]);

  if (loading || !lead) {
    return (
      <DetailPanelPortal>
        <div className={`fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-[60] flex items-center justify-center ${getCardClass()}`}>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </DetailPanelPortal>
    );
  }

  const statusColor = STATUS_COLORS[lead.status];

  return (
    <DetailPanelPortal>
      <div className={`fixed inset-y-0 right-0 w-full max-w-md bg-white shadow-2xl z-[60] flex flex-col pb-[env(safe-area-inset-bottom)] ${getCardClass()}`}>
        {/* 헤더 */}
        <div className={`${statusColor.bg} px-6 py-4 border-b ${statusColor.border}`}>
          <div className="flex items-start justify-between">
            <div>
              <span className={`text-xs font-medium ${statusColor.text}`}>
                {STATUS_LABELS[lead.status]}
              </span>
              <h2 className="text-lg font-semibold text-slate-800 mt-1">
                {lead.bizName}
              </h2>
              {lead.medicalSubject && (
                <p className="text-sm text-slate-600">{lead.medicalSubject}</p>
              )}
            </div>
            <button
              onClick={onClose}
              title="닫기"
              className="p-2 hover:bg-white/50 rounded-lg transition-colors"
            >
              <X className="w-5 h-5 text-slate-600" />
            </button>
          </div>
        </div>

        {/* 빠른 액션 */}
        <div className="flex gap-2 px-4 py-3 border-b border-slate-200 bg-slate-50/50">
          {lead.phone && (
            <a
              href={generateTelLink(lead.phone)}
              className="flex-1 flex items-center justify-center gap-2 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-all hover:scale-105 active:scale-95 animate-float-subtle"
            >
              <Phone className="w-4 h-4" />
              <span className="text-sm">전화</span>
            </a>
          )}
          <button
            onClick={() => setShowCallModal(true)}
            className="flex-1 flex items-center justify-center gap-2 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all hover:scale-105 active:scale-95 animate-float-subtle delay-100"
          >
            <FileText className="w-4 h-4" />
            <span className="text-sm">통화기록</span>
          </button>
          <button
            onClick={() => setShowSmartMatcher(true)}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-lg hover:opacity-95 transition-all hover:scale-105 active:scale-95 shadow-sm font-semibold"
          >
            <Sparkles className="w-4 h-4 animate-pulse" />
            <span className="text-sm">AI 매칭</span>
          </button>
          <button
            onClick={() => setShowProposalForm(true)}
            className="flex-1 flex items-center justify-center gap-2 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-all hover:scale-105 active:scale-95 animate-float-subtle delay-200"
          >
            <Mail className="w-4 h-4" />
            <span className="text-sm">제안서</span>
          </button>
        </div>

        {/* 탭 */}
        <div className="flex border-b border-slate-200">
          {[
            { key: 'info', label: '정보' },
            { key: 'calls', label: `통화 (${lead.callLogs?.length || 0})` },
            { key: 'proposals', label: `제안서 (${lead.proposals?.length || 0})` },
            { key: 'activity', label: '활동' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as typeof activeTab)}
              className={`flex-1 py-4 text-sm font-medium transition-colors ${activeTab === tab.key
                ? 'text-blue-600 border-b-2 border-blue-600'
                : 'text-slate-500 hover:text-slate-700'
                }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 컨텐츠 */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === 'info' && (
            <div className="space-y-6">
              {/* 기본 정보 */}
              <section>
                <h3 className="text-sm font-semibold text-slate-700 mb-3">기본 정보</h3>
                <div className="space-y-3">
                  {lead.roadAddress && (
                    <div className="flex items-start gap-3">
                      <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-slate-600">{lead.roadAddress}</span>
                    </div>
                  )}
                  {lead.nearestStation && (
                    <button
                      onClick={() => setShowStationInfo(true)}
                      className="flex items-start gap-3 w-full text-left hover:bg-slate-50 -mx-2 px-2 py-2 rounded-xl transition-all group border border-transparent hover:border-blue-100"
                    >
                      <div className="p-2 bg-blue-50 rounded-lg group-hover:bg-blue-100 transition-colors">
                        <Train className="w-5 h-5 text-blue-500" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800">
                            {lead.nearestStation.endsWith('역') ? lead.nearestStation : lead.nearestStation + '역'}
                          </span>
                          {lead.nearestExitNo ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-600 text-white text-xs font-bold rounded-full">
                              <Plus className="w-3 h-3" />
                              {lead.nearestExitNo}번 출구 인근
                            </span>
                          ) : (
                            <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                              출구 정보 확인 중
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          {lead.stationDistance && (
                            <span className="text-sm text-slate-500">
                              거리: {formatDistance(lead.stationDistance)}
                            </span>
                          )}
                          <span className="text-xs text-blue-500 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                            • 상세 정보 및 편의시설 보기
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-500 mt-2 transition-transform group-hover:translate-x-1" />
                    </button>
                  )}
                  {lead.licenseDate && (
                    <div className="flex items-start gap-3">
                      <Calendar className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-slate-600">
                        인허가: {lead.licenseDate}
                      </span>
                    </div>
                  )}
                  {lead.phone && (
                    <div className="flex items-start gap-3">
                      <Phone className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                      <span className="text-sm text-slate-600">{lead.phone}</span>
                    </div>
                  )}
                </div>
              </section>

              {/* 담당자 정보 */}
              {lead.assignedToName && (
                <section className="p-4 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <User className="w-5 h-5 text-purple-600" />
                    <div>
                      <h3 className="text-sm font-semibold text-purple-800">담당 영업사원</h3>
                      <p className="text-sm text-purple-600">{lead.assignedToName}</p>
                      {lead.assignedAt && (
                        <p className="text-xs text-purple-400 mt-0.5">
                          {new Date(lead.assignedAt).toLocaleDateString('ko-KR')} 지정
                        </p>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {/* CRM 정보 - LeadWithCRM 필수 필드 */}
              {(lead.email || lead.contactPerson || lead.preferredContactTime || lead.budgetRange) && (
                <section className="p-4 bg-emerald-50 rounded-lg border border-emerald-100">
                  <h3 className="text-sm font-semibold text-emerald-800 mb-3 flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    CRM 정보
                  </h3>
                  <div className="space-y-2">
                    {lead.email && (
                      <div className="flex items-start gap-3">
                        <Mail className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-emerald-600 font-medium">이메일</p>
                          <p className="text-sm text-slate-700">{lead.email}</p>
                        </div>
                      </div>
                    )}
                    {lead.contactPerson && (
                      <div className="flex items-start gap-3">
                        <User className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-emerald-600 font-medium">담당자</p>
                          <p className="text-sm text-slate-700">{lead.contactPerson}</p>
                        </div>
                      </div>
                    )}
                    {lead.preferredContactTime && (
                      <div className="flex items-start gap-3">
                        <Clock className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-emerald-600 font-medium">선호 연락 시간</p>
                          <p className="text-sm text-slate-700">{lead.preferredContactTime}</p>
                        </div>
                      </div>
                    )}
                    {lead.budgetRange && (
                      <div className="flex items-start gap-3">
                        <DollarSign className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-xs text-emerald-600 font-medium">예산 범위</p>
                          <p className="text-sm text-slate-700">{lead.budgetRange}</p>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* 인근 광고매체 */}
              {inventoryCount > 0 && (
                <section className="p-4 bg-blue-50 rounded-lg">
                  <button 
                    onClick={() => setShowStationInfo(true)}
                    className="w-full flex items-center justify-between text-left group"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-blue-800 flex items-center gap-2">
                        <Tag className="w-4 h-4" />
                        인근 광고매체
                      </h3>
                      <p className="text-sm text-blue-600">
                        {inventoryCount}개의 가용 광고 위치가 있습니다.
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-blue-500 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                      목록보기
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </button>
                  
                  {/* 간이 리스트 (3개까지만) */}
                  <div className="mt-3 space-y-2">
                    {inventory.slice(0, 3).map(item => (
                      <div key={item.id} className="text-xs bg-white/50 p-2 rounded border border-blue-100 flex justify-between items-center">
                        <span className="font-medium text-slate-700">{AD_TYPE_LABELS[item.adType] || item.adType}</span>
                        <span className="text-slate-500">{item.locationCode}</span>
                        <span className="text-blue-600 font-bold">{item.priceMonthly?.toLocaleString()}원</span>
                      </div>
                    ))}
                    {inventoryCount > 3 && (
                      <p className="text-xs text-blue-400 text-center">외 {inventoryCount - 3}개 더 있음</p>
                    )}
                  </div>
                </section>
              )}

              {/* 영업 진행 체크리스트 */}
              <section>
                <h3 className="text-sm font-semibold text-slate-700 mb-3">
                  영업 진행 상황
                </h3>
                <ProgressChecklist
                  leadId={leadId}
                  onUpdate={() => {
                    loadLead();
                    onStatusChange?.();
                  }}
                />
              </section>

              {/* 메모 */}
              {lead.notes && (
                <section>
                  <h3 className="text-sm font-semibold text-slate-700 mb-3">메모</h3>
                  <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg">
                    {lead.notes}
                  </p>
                </section>
              )}

              {/* 역사 도면 - 맨 아래에 추가 */}
              <StationFloorPlans floorPlans={floorPlans} inventory={inventory} />
            </div>
          )}

          {activeTab === 'calls' && (
            <div className="space-y-3">
              {lead.callLogs && lead.callLogs.length > 0 ? (
                lead.callLogs.map(log => (
                  <CallLogCard key={log.id} log={log} />
                ))
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <Phone className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>통화 기록이 없습니다.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'proposals' && (
            <div className="space-y-4">
              {/* 새 제안서 버튼 */}
              <button
                onClick={() => setShowProposalForm(true)}
                className="w-full flex items-center justify-center gap-2 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                <Plus className="w-4 h-4" />
                새 제안서 작성
              </button>

              {/* 제안서 목록 */}
              {lead.proposals && lead.proposals.length > 0 ? (
                lead.proposals.map(proposal => (
                  <ProposalCard
                    key={proposal.id}
                    proposal={proposal}
                    onStatusChange={async (status) => {
                      await updateProposal(proposal.id, { status });
                      loadLead();
                      onStatusChange?.();
                    }}
                    onDownloadPDF={() => downloadProposalPDF(proposal.id)}
                    onSendEmail={() => {
                      setSelectedProposal(proposal);
                      setShowEmailModal(true);
                    }}
                    currentUser={currentUser}
                  />
                ))
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>제안서가 없습니다.</p>
                  <p className="text-sm mt-1">위 버튼을 클릭하여 첫 제안서를 작성하세요.</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'activity' && (
            <ActivityTimeline leadId={leadId} />
          )}
        </div>
      </div>

      {/* 이메일 발송 모달 */}
      <SendEmailModal
        isOpen={showEmailModal}
        onClose={() => {
          setShowEmailModal(false);
          setSelectedProposal(null);
        }}
        defaultEmail={selectedProposal?.emailRecipient || ''}
        defaultSubject={selectedProposal ? `[제안서] ${selectedProposal.title}` : ''}
        defaultBody={selectedProposal && lead ? `${lead.bizName} 원장님, 요청하신 제안서를 송부드립니다.\n\n확인 부탁드립니다.\n\n감사합니다.` : ''}
        onSend={async (data) => {
          if (!selectedProposal) return;
          const result = await sendProposalEmail(selectedProposal.id, data);
          if (result.success) {
            toast.success('이메일이 발송되었습니다.');
            loadLead();
            onStatusChange?.();
          } else {
            toast.error(`발송 실패: ${result.message}`);
          }
        }}
      />

      {/* 통화 기록 모달 */}
      {showCallModal && (
        <CallLogModal
          leadId={leadId}
          leadName={lead.bizName}
          phone={lead.phone}
          onClose={() => setShowCallModal(false)}
          onSuccess={() => {
            loadLead();
            onStatusChange?.();
          }}
        />
      )}

      {/* AI 스마트 매체 매칭 & ROI 예측 리포트 */}
      {showSmartMatcher && (
        <SmartAdMatcherModal
          lead={lead}
          inventory={inventory}
          onClose={() => setShowSmartMatcher(false)}
        />
      )}

      {/* 제안서 작성 폼 */}
      {showProposalForm && (
        <ProposalForm
          lead={lead}
          onClose={() => setShowProposalForm(false)}
          onSuccess={() => {
            loadLead();
            onStatusChange?.();
          }}
        />
      )}

      {/* 역사 정보 모달 */}
      {lead.nearestStation && (
        <StationInfoModal
          isOpen={showStationInfo}
          onClose={() => setShowStationInfo(false)}
          stationName={lead.nearestStation}
          stationLines={lead.stationLines || ['1']}
          nearestExitNo={lead.nearestExitNo}
        />
      )}
    </DetailPanelPortal>
  );
}

/**
 * 통화 기록 카드
 */
function CallLogCard({ log }: { log: CallLog }) {
  const outcomeColor = CALL_OUTCOME_COLORS[log.outcome];

  return (
    <div className="p-4 bg-white border border-slate-200 rounded-lg">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-1 text-xs font-medium rounded ${outcomeColor.bg} ${outcomeColor.text}`}
          >
            {CALL_OUTCOME_LABELS[log.outcome]}
          </span>
          {log.durationSeconds && (
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-3 h-3" />
              {Math.ceil(log.durationSeconds / 60)}분
            </span>
          )}
        </div>
        <span className="text-xs text-slate-400">
          {new Date(log.calledAt).toLocaleString('ko-KR')}
        </span>
      </div>

      {log.contactPerson && (
        <p className="text-sm text-slate-600 mt-2">
          담당자: {log.contactPerson}
        </p>
      )}

      {log.notes && (
        <p className="text-sm text-slate-600 mt-2 bg-slate-50 p-2 rounded">
          {log.notes}
        </p>
      )}

      {log.nextAction && (
        <p className="text-sm text-blue-600 mt-2">
          다음: {log.nextAction}
          {log.nextContactDate && ` (${log.nextContactDate})`}
        </p>
      )}
    </div>
  );
}

/**
 * 제안서 카드
 */
function ProposalCard({
  proposal,
  onStatusChange,
  onDownloadPDF,
  onSendEmail,
  currentUser,
}: {
  proposal: Proposal;
  onStatusChange: (status: ProposalStatus) => void;
  onDownloadPDF: () => void;
  onSendEmail: () => void;
  currentUser?: UserInfo | null;
}) {
  const [showMenu, setShowMenu] = useState(false);
  const statusColor = PROPOSAL_STATUS_COLORS[proposal.status];

  const statusOptions: ProposalStatus[] = ['DRAFT', 'SENT', 'VIEWED', 'ACCEPTED', 'REJECTED'];

  const isExternal = proposal.isExternal;
  const fileType = proposal.fileType?.toUpperCase() || 'PDF';

  const handleDownload = async () => {
    // 로그 기록
    await logProposalAccess(proposal.id, 'DOWNLOAD', {
      email: currentUser?.email,
      userId: currentUser?.id
    });

    if (isExternal && proposal.pdfUrl) {
      // 외부 파일은 저장소 URL로 직접 열기
      window.open(proposal.pdfUrl, '_blank');
    } else {
      // 자동 생성 파일은 기존 다운로드 로직 수행
      onDownloadPDF();
    }
  };

  const handleView = async () => {
    // 로그 기록
    await logProposalAccess(proposal.id, 'VIEW', {
      email: currentUser?.email,
      userId: currentUser?.id
    });
    
    if (isExternal && proposal.pdfUrl) {
      window.open(proposal.pdfUrl, '_blank');
    } else {
      onDownloadPDF(); // 상세 뷰어가 따로 없으므로 다운로드/열기 동일하게 처리
    }
  };

  return (
    <div className={`p-4 rounded-xl border transition-all duration-300 animate-float-subtle ${
      isExternal 
        ? 'bg-amber-50/10 border-amber-200/30' 
        : 'bg-white border-slate-200 shadow-sm'
    }`}>
      {/* 헤더 */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <h4 className="font-bold text-slate-800 leading-tight">
              {proposal.title}
            </h4>
            {isExternal && (
              <span className="shrink-0 px-2 py-0.5 rounded-full text-xs font-black bg-amber-500 text-white uppercase tracking-tighter shadow-sm shadow-amber-500/20">
                {fileType}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Calendar className="w-3 h-3" />
            {proposal.createdAt ? new Date(proposal.createdAt).toLocaleDateString('ko-KR') : '날짜 없음'}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-1 text-xs font-bold rounded-lg border shadow-sm ${statusColor.bg} ${statusColor.text} border-slate-200/50`}
          >
            {PROPOSAL_STATUS_LABELS[proposal.status]}
          </span>
          <div className="relative">
            <button
              onClick={() => setShowMenu(!showMenu)}
              title="상태 변경 메뉴"
              className="p-1.5 hover:bg-slate-100 rounded-full transition-colors"
            >
              <MoreVertical className="w-4 h-4 text-slate-400" />
            </button>
            {showMenu && (
              <div className="absolute right-0 mt-2 w-36 bg-white border border-slate-200 rounded-2xl shadow-xl z-20 py-1 overflow-hidden animate-scale-in">
                <div className="px-3 py-1.5 border-b border-slate-50 mb-1">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">상태 변경</span>
                </div>
                {statusOptions.map(status => (
                  <button
                    key={status}
                    onClick={() => {
                      onStatusChange(status);
                      setShowMenu(false);
                    }}
                    className={`w-full px-3 py-2 text-left text-xs transition-colors flex items-center justify-between group ${
                      proposal.status === status 
                        ? 'bg-slate-50 text-[var(--metro-line2)] font-bold' 
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {PROPOSAL_STATUS_LABELS[status]}
                    {proposal.status === status && <Check className="w-3 h-3" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 정보 */}
      <div className="mt-3 space-y-2">
        {!isExternal ? (
          <>
            {proposal.inventoryIds && proposal.inventoryIds.length > 0 && (
              <div className="flex items-center gap-2 text-sm text-slate-600">
                <FileText className="w-4 h-4 text-slate-400" />
                <span>광고 매체 {proposal.inventoryIds.length}개</span>
              </div>
            )}
            {proposal.finalPrice && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-slate-600">월 광고비:</span>
                <span className="font-semibold text-blue-600">
                  {proposal.finalPrice.toLocaleString()}원
                </span>
                {proposal.discountRate && proposal.discountRate > 0 && (
                  <span className="text-xs text-red-500">(-{proposal.discountRate}%)</span>
                )}
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center gap-2 text-sm text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
            <div className={`p-1.5 rounded ${fileType === 'PDF' ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
              <FileText className="w-4 h-4" />
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-medium text-slate-500 mb-0.5">업로드된 파일</p>
              <p className="truncate text-slate-700">{proposal.originalFilename || '제안서 파일'}</p>
            </div>
          </div>
        )}
        
        {proposal.sentAt && (
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Send className="w-3 h-3" />
            <span>최종 상태 일시: {new Date(proposal.sentAt).toLocaleString('ko-KR')}</span>
          </div>
        )}
      </div>

      {/* 액션 버튼 */}
      <div className="mt-4 flex gap-2">
        <button
          onClick={handleView}
          className="flex-1 flex items-center justify-center gap-1 py-2 text-sm text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
        >
          <FileText className="w-4 h-4" />
          열람
        </button>
        <button
          onClick={handleDownload}
          className="flex-1 flex items-center justify-center gap-1 py-2 text-sm text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
        >
          <Download className="w-4 h-4" />
          {fileType}
        </button>
        <button
          onClick={onSendEmail}
          className="flex-1 flex items-center justify-center gap-1 py-2 text-sm rounded-lg transition-colors bg-blue-50 text-blue-600 hover:bg-blue-100"
        >
          <Mail className="w-4 h-4" />
          {proposal.status === 'SENT' ? '재발송' : '이메일 발송'}
        </button>
      </div>
    </div>
  );
}

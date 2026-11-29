import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Camera,
  CheckCircle2,
  Crosshair,
  Eye,
  ImagePlus,
  Loader2,
  Lock,
  MapPinned,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  SwitchCamera,
  Trash2,
  Upload,
  Video,
} from 'lucide-react';
import {
  BENGALURU_WARDS,
  MUNICIPAL_DEPARTMENTS,
  REPORT_CATEGORIES,
  REPORT_SEVERITIES,
} from '../data/bengaluruData';
import { t } from '../i18n/translations';
import { readApiJson, readJsonBody } from '../services/apiClient';
import {
  AIAnalysisResult,
  CivicReport,
  LanguageCode,
  ReportCategory,
  ReportSeverity,
  ScreenRoute,
  UserProfile,
} from '../types/civic';
import { CivicImage } from './CivicIllustration';
import { SeverityText, StatusLabel } from './StatusMeta';
import { PremiumButton, Reveal, useToast } from './ui/Premium';

const MAX_IMAGE_EDGE = 1600;

function compressImage(file: File | Blob, mimeType = 'image/jpeg'): Promise<{ dataUrl: string; bytes: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error('The selected file is not a readable image.'));
      image.onload = () => {
        const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(image.width, image.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        const context = canvas.getContext('2d');
        if (!context) {
          reject(new Error('Image processing is unavailable in this browser.'));
          return;
        }
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({ dataUrl, bytes: Math.round((dataUrl.length * 3) / 4) });
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

interface CivicSightFlowProps {
  step: 'create' | 'preview' | 'success';
  lang: LanguageCode;
  isOnline: boolean;
  existingReports: CivicReport[];
  currentUser: UserProfile | null;
  onStepChange: (route: ScreenRoute) => void;
  onSubmitReport: (newReport: CivicReport) => void;
  onQueueOfflineDraft: (draftTitle: string) => void;
  lastSubmittedReport: CivicReport | null;
}

export const CivicSightFlow: React.FC<CivicSightFlowProps> = ({
  step,
  lang,
  isOnline,
  existingReports,
  currentUser,
  onStepChange,
  onSubmitReport,
  onQueueOfflineDraft,
  lastSubmittedReport,
}) => {
  const { pushToast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ReportCategory>('Pothole');
  const [severity, setSeverity] = useState<ReportSeverity>('High');
  const [wardId, setWardId] = useState(currentUser?.wardId || 'w-80');
  const [departmentId, setDepartmentId] = useState('dept-roads');
  const [addressLabel, setAddressLabel] = useState('12th Main Road, Near Park Corner');
  const [tagsInput, setTagsInput] = useState('#Indiranagar, #Bengaluru');
  const [isUrgent, setIsUrgent] = useState(false);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [privacyMaskedLocation, setPrivacyMaskedLocation] = useState(false);
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [mediaDataUrl, setMediaDataUrl] = useState<string | undefined>(undefined);
  const [mediaMime, setMediaMime] = useState<string>('image/jpeg');
  const [mediaBytes, setMediaBytes] = useState<number | undefined>(undefined);
  const [uploadedUrl, setUploadedUrl] = useState<string | undefined>(undefined);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [photoPreview, setPhotoPreview] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [dragActive, setDragActive] = useState(false);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<AIAnalysisResult | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [gpsNotice, setGpsNotice] = useState<string | null>(null);
  const [tagLocation, setTagLocation] = useState(false);
  const [geoCoords, setGeoCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationAddress, setLocationAddress] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const selectedWard = BENGALURU_WARDS.find((w) => w.id === wardId) ?? BENGALURU_WARDS[0];
  const selectedDept = MUNICIPAL_DEPARTMENTS.find((d) => d.id === departmentId) ?? MUNICIPAL_DEPARTMENTS[0];

  // Always release the camera stream when leaving the report flow or unmounting.
  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const processImageFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      pushToast('Please choose an image file.', 'error');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      pushToast('That image is over 20 MB. Please choose a smaller file.', 'error');
      return;
    }
    setProcessing(true);
    setCameraError(null);
    try {
      const result = await compressImage(file);
      setMediaType('image');
      setMediaMime('image/jpeg');
      setMediaDataUrl(result.dataUrl);
      setMediaBytes(result.bytes);
      setUploadedUrl(undefined);
      setUploadProgress(100);
      setPhotoPreview(true);
      pushToast(`Photo optimized to ${Math.max(1, Math.round(result.bytes / 1024))} KB.`, 'success');
    } catch (error) {
      setCameraError(error instanceof Error ? error.message : 'Image processing failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (type === 'image') {
      await processImageFile(file);
      return;
    }
    if (!file.type.startsWith('video/') || file.size > 40 * 1024 * 1024) {
      pushToast('Choose a video under 40 MB.', 'error');
      return;
    }
    setProcessing(true);
    const reader = new FileReader();
    reader.onload = () => {
      setMediaType('video');
      setMediaMime(file.type || 'video/mp4');
      setMediaDataUrl(String(reader.result));
      setMediaBytes(file.size);
      setUploadedUrl(undefined);
      setUploadProgress(100);
      setPhotoPreview(true);
      setProcessing(false);
    };
    reader.onerror = () => {
      setProcessing(false);
      pushToast('Could not read that video.', 'error');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = async (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    const file = event.dataTransfer.files?.[0];
    if (!file) return;
    if (file.type.startsWith('video/')) {
      await handleFileChange({ target: { files: [file] } } as unknown as React.ChangeEvent<HTMLInputElement>, 'video');
    } else {
      await processImageFile(file);
    }
  };

  const startCamera = async (facing: 'environment' | 'user' = facingMode) => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API is unavailable here. Upload a photo from your device instead.');
      return;
    }
    stopCamera();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: false,
      });
      streamRef.current = stream;
      setFacingMode(facing);
      setCameraActive(true);
      window.setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 60);
    } catch {
      setCameraError('Camera permission was denied or no camera was found. You can upload a photo below.');
    }
  };

  const switchCamera = () => {
    stopCamera();
    void startCamera(facingMode === 'environment' ? 'user' : 'environment');
  };

  const capturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const scale = Math.min(1, MAX_IMAGE_EDGE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const context = canvas.getContext('2d');
    if (!context) return;
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    setMediaType('image');
    setMediaMime('image/jpeg');
    setMediaDataUrl(dataUrl);
    setMediaBytes(Math.round((dataUrl.length * 3) / 4));
    setUploadedUrl(undefined);
    setUploadProgress(100);
    setPhotoPreview(true);
    stopCamera();
  };

  const removeMedia = () => {
    setMediaDataUrl(undefined);
    setMediaBytes(undefined);
    setUploadedUrl(undefined);
    setUploadProgress(0);
    setPhotoPreview(false);
    setAiResult(null);
  };

  const uploadEvidence = async (): Promise<string | undefined> => {
    if (!mediaDataUrl || mediaType !== 'image' || uploadedUrl) return uploadedUrl;
    try {
      const response = await fetch('/api/media/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl: mediaDataUrl, mimeType: mediaMime }),
      });
      if (!response.ok) return undefined;
      const data = await readApiJson(response);
      setUploadedUrl(data.url);
      return data.url as string;
    } catch {
      return undefined;
    }
  };

  const handleAutoGPS = (explicitConsent = true) => {
    if (!explicitConsent) {
      setTagLocation(false);
      setGeoCoords(null);
      setGpsNotice(null);
      return;
    }
    if (!navigator.geolocation) {
      setGpsNotice(`Using ward centroid for ${selectedWard.name}: ${selectedWard.lat}, ${selectedWard.lng}`);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setGeoCoords({ lat, lng });
        const nearest = BENGALURU_WARDS.reduce((best, ward) => {
          const distance = Math.hypot(ward.lat - lat, (ward.lng - lng) * 0.95);
          return distance < best.distance ? { ward, distance } : best;
        }, { ward: selectedWard, distance: Number.POSITIVE_INFINITY });
        setWardId(nearest.ward.id);
        setGpsNotice(`GPS locked at ${lat.toFixed(4)}, ${lng.toFixed(4)} · nearest BBMP ward: ${nearest.ward.name}`);
        try {
          const response = await fetch(`/api/maps/reverse?lat=${lat.toFixed(6)}&lng=${lng.toFixed(6)}`);
          if (response.ok) {
            const data = await readApiJson(response);
            setLocationAddress(data.displayName);
            if (String(data.displayName).length > 10) {
              setAddressLabel(String(data.displayName).split(',').slice(0, 2).join(','));
            }
          }
        } catch {
          // Reverse geocoding is best-effort; coordinates remain stored.
        }
        pushToast('Location captured. Your exact coordinates stay private if masking is enabled.', 'success');
      },
      () => {
        setGpsNotice(`Location unavailable. Using ${selectedWard.name} ward centroid (${selectedWard.lat}, ${selectedWard.lng}).`);
        pushToast('Location permission was not granted. You can still select a ward manually.', 'info');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleRunAI = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch('/api/ai/analyze-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description,
          imageBase64: mediaType === 'image' ? mediaDataUrl : undefined,
          mimeType: mediaMime,
          existingReports: existingReports.map((r) => ({
            complaintId: r.complaintId,
            title: r.title,
            wardName: r.wardName,
            category: r.category,
          })),
        }),
      });
      const data = await readJsonBody(res);
      if (!res.ok) {
        if (data.duplicateCandidates?.length) {
          setAiResult({
            suggestedCategory: category,
            suggestedTitle: title,
            suggestedDepartmentId: departmentId,
            suggestedDepartmentName: selectedDept.name,
            suggestedSeverity: severity,
            qualityWarning: null,
            authenticityFlag: null,
            duplicateCandidates: data.duplicateCandidates,
            source: 'heuristic',
          });
        }
        throw new Error(data.error || 'AI service unavailable');
      }
      setAiResult(data);
      if (REPORT_CATEGORIES.includes(data.suggestedCategory)) {
        setCategory(data.suggestedCategory);
      }
      if (REPORT_SEVERITIES.includes(data.suggestedSeverity)) {
        setSeverity(data.suggestedSeverity);
      }
      if (data.suggestedTitle && !title.trim()) {
        setTitle(data.suggestedTitle);
      }
      if (MUNICIPAL_DEPARTMENTS.some((d) => d.id === data.suggestedDepartmentId)) {
        setDepartmentId(data.suggestedDepartmentId);
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI assistant unavailable right now.');
    } finally {
      setAiLoading(false);
    }
  };

  const buildDraftReport = (): CivicReport => {
    const seq = String(130 + existingReports.length).padStart(6, '0');
    return {
      id: `rep-${Date.now()}`,
      complaintId: `BRU-CIV-2026-${seq}`,
      title: title.trim() || `${category} reported in ${selectedWard.name}`,
      description: description.trim() || 'Reported via CivicSight mobile reporting flow.',
      category,
      severity,
      status: 'Submitted',
      isUrgent,
      isAnonymous,
      privacyMaskedLocation,
      reporterId: currentUser?.id || 'u-citizen-1',
      reporterName: isAnonymous ? 'Anonymous Citizen' : currentUser?.name || 'Bengaluru Citizen',
      reporterHandle: isAnonymous ? '@verified_resident' : '@citizen_blr',
      reporterVerified: currentUser?.verified ?? true,
      city: 'Bengaluru',
      wardId: selectedWard.id,
      wardName: selectedWard.name,
      zoneName: selectedWard.zoneName,
      addressLabel: privacyMaskedLocation ? `${selectedWard.name} (Approx. Zone Masked)` : addressLabel,
      lat: geoCoords?.lat ?? selectedWard.lat,
      lng: geoCoords?.lng ?? selectedWard.lng,
      mapX: selectedWard.mapX,
      mapY: selectedWard.mapY,
      distanceKm: 0.4,
      departmentId: selectedDept.id,
      departmentName: selectedDept.name,
      mediaType,
      mediaUrl: uploadedUrl ?? mediaDataUrl,
      mediaBytes,
      locationTagged: Boolean(geoCoords),
      locationAddress: locationAddress ?? undefined,
      videoDurationSec: mediaType === 'video' ? 14 : undefined,
      tags: tagsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      supportersCount: 1,
      affectedCount: 1,
      communityVerifications: 0,
      duplicateCount: aiResult?.duplicateCandidates.length ?? 0,
      comments: [],
      auditTimeline: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toISOString(),
          actorName: isAnonymous ? 'Anonymous Citizen' : currentUser?.name || 'Bengaluru Citizen',
          actorRole: 'citizen',
          action: 'Submitted via CivicSight',
          toStatus: 'Submitted',
        },
        {
          id: `aud-${Date.now() + 1}`,
          timestamp: new Date().toISOString(),
          actorName: 'CivicSight Triage',
          actorRole: 'system',
          action: `Routed to ${selectedDept.name} (${selectedWard.name})`,
        },
      ],
      isDemoData: false,
    };
  };

  if (step === 'success' && lastSubmittedReport) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900 bg-white dark:bg-neutral-900 p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <p className="mt-4 font-mono-tabular text-sm font-bold text-emerald-700 dark:text-emerald-400">
            {lastSubmittedReport.complaintId}
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            CivicSight Report Submitted
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Your report has been logged in Bengaluru’s municipal queue and routed to{' '}
            <strong>{lastSubmittedReport.departmentName}</strong>.
          </p>

          <div className="mt-6 rounded-xl border border-slate-200 dark:border-neutral-800 bg-slate-50 dark:bg-neutral-950 p-4 text-left space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Status</span>
              <StatusLabel status={lastSubmittedReport.status} />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Ward & Zone</span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {lastSubmittedReport.wardName} · {lastSubmittedReport.zoneName}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Reward Evaluation</span>
              <span className="font-medium text-amber-700 dark:text-amber-400">
                Pending department verification
              </span>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onStepChange('citizen-home')}
              className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              View in Citizen Feed
            </button>
            <button
              type="button"
              onClick={() => onStepChange('civicsight-create')}
              className="rounded-xl border border-slate-300 dark:border-neutral-700 px-5 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200"
            >
              Report Another Issue
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'preview') {
    const draft = buildDraftReport();
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <button
          type="button"
          onClick={() => onStepChange('civicsight-create')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Edit Report Details
        </button>

        <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 overflow-hidden">
          <div className="p-6 border-b border-slate-200 dark:border-neutral-800">
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">Preview Before Submission</h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Confirm consent, location privacy, and accuracy before publishing to Bengaluru’s civic feed.
            </p>
          </div>

          <CivicImage
            src={draft.mediaUrl}
            alt={draft.title}
            category={draft.category}
            title={draft.title}
            mediaType={draft.mediaType}
            className="w-full h-64 object-cover"
          />

          <div className="p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">{draft.category}</span>
              <span>·</span>
              <span>{draft.wardName}</span>
              <span>·</span>
              <SeverityText severity={draft.severity} />
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{draft.title}</h2>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{draft.description}</p>

            <div className="grid sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-neutral-800 text-xs">
              <div>
                <span className="text-slate-500">Assigned Department:</span>{' '}
                <strong className="text-slate-800 dark:text-slate-200">{draft.departmentName}</strong>
              </div>
              <div>
                <span className="text-slate-500">Reporter Identity:</span>{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {draft.isAnonymous ? 'Anonymous (Private)' : draft.reporterName}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Location Visibility:</span>{' '}
                <strong className="text-slate-800 dark:text-slate-200">
                  {draft.privacyMaskedLocation ? 'Masked Residential Radius' : draft.addressLabel}
                </strong>
              </div>
            </div>

            <div className="pt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={async () => {
                  if (!isOnline) {
                    onQueueOfflineDraft(draft.title);
                    onStepChange('offline');
                    return;
                  }
                  let storedUrl = uploadedUrl;
                  if (mediaType === 'image' && mediaDataUrl && !uploadedUrl) {
                    setProcessing(true);
                    storedUrl = await uploadEvidence();
                    setProcessing(false);
                  }
                  onSubmitReport({ ...draft, mediaUrl: storedUrl ?? mediaDataUrl });
                }}
                className="flex-1 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 transition-colors"
              >
                {isOnline ? t(lang, 'submitReport') : 'Save to Offline Sync Queue'}
              </button>
              <button
                type="button"
                onClick={() => onStepChange('civicsight-create')}
                className="rounded-xl border border-slate-300 dark:border-neutral-700 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Back to Edit
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="hero-mesh min-h-screen">
      <div className="max-w-5xl mx-auto px-4 py-6 sm:py-10">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-700 dark:text-emerald-400">
              CivicSight · Capture & Triage
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Report a <span className="gradient-text">Bengaluru</span> Civic Issue
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Capture evidence, add context, and let AI assist with classification — you stay in control.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStepChange('citizen-home')}
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-white dark:border-neutral-700 dark:text-slate-300 dark:hover:bg-neutral-800"
          >
            Cancel
          </button>
        </Reveal>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Main Form */}
          <div className="space-y-6 lg:col-span-8">
            {/* Media Capture / Upload Card */}
            <Reveal className="premium-card rounded-[22px] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">1</span>
                  Evidence Photo or Video
                </h2>
                {mediaBytes && (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    {Math.max(1, Math.round(mediaBytes / 1024))} KB optimized
                  </span>
                )}
              </div>

              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`mt-4 rounded-2xl border-2 border-dashed p-4 transition ${
                  dragActive
                    ? 'border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : 'border-slate-200 bg-slate-50/60 dark:border-neutral-700 dark:bg-neutral-950/40'
                }`}
              >
                <div className="flex flex-wrap gap-2.5">
                  <PremiumButton
                    onClick={() => (cameraActive ? stopCamera() : void startCamera())}
                    className="min-h-[42px] px-4 py-2 text-xs"
                    icon={<Camera className="h-4 w-4" />}
                  >
                    {cameraActive ? 'Close camera' : 'Open camera'}
                  </PremiumButton>
                  <PremiumButton
                    variant="secondary"
                    onClick={() => document.getElementById('cs-photo-upload')?.click()}
                    className="min-h-[42px] px-4 py-2 text-xs"
                    icon={<ImagePlus className="h-4 w-4" />}
                  >
                    Upload photo
                  </PremiumButton>
                  <PremiumButton
                    variant="secondary"
                    onClick={() => document.getElementById('cs-video-upload')?.click()}
                    className="min-h-[42px] px-4 py-2 text-xs"
                    icon={<Video className="h-4 w-4" />}
                  >
                    Upload video
                  </PremiumButton>
                  <input
                    id="cs-photo-upload"
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(event) => handleFileChange(event, 'image')}
                  />
                  <input
                    id="cs-video-upload"
                    type="file"
                    accept="video/*"
                    className="sr-only"
                    onChange={(event) => handleFileChange(event, 'video')}
                  />
                  <p className="ml-auto self-center text-[11px] text-slate-500 dark:text-slate-400">Drag & drop supported · max 20 MB photo</p>
                </div>
              </div>

              <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                Camera opens only when you tap "Open camera". Photos are compressed on your device before upload; you can retake or remove them at any time.
              </p>
              {cameraError && (
                <p role="alert" className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                  {cameraError}
                </p>
              )}

              {processing && (
                <div className="mt-4 flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <Loader2 className="h-4 w-4 animate-spin" /> Optimizing evidence…
                </div>
              )}

              {cameraActive && (
                <div className="mt-4 space-y-3">
                  <div className="relative overflow-hidden rounded-2xl bg-slate-950">
                    <video ref={videoRef} autoPlay playsInline muted className="h-64 w-full object-cover sm:h-80" />
                    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                      <div className="absolute inset-5 rounded-xl border border-white/25" />
                      <span className="absolute left-5 top-5 h-5 w-5 border-l-2 border-t-2 border-emerald-300" />
                      <span className="absolute right-5 top-5 h-5 w-5 border-r-2 border-t-2 border-emerald-300" />
                      <span className="absolute bottom-5 left-5 h-5 w-5 border-b-2 border-l-2 border-emerald-300" />
                      <span className="absolute bottom-5 right-5 h-5 w-5 border-b-2 border-r-2 border-emerald-300" />
                      <div className="animate-scan absolute inset-x-6 h-px bg-emerald-300/70" />
                    </div>
                    <span className="absolute left-7 top-7 rounded-md bg-black/45 px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-white">
                      {facingMode === 'environment' ? 'Rear camera' : 'Front camera'} · live
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PremiumButton onClick={capturePhoto} className="px-5 py-2.5 text-xs" icon={<Camera className="h-4 w-4" />}>
                      Capture photo
                    </PremiumButton>
                    <PremiumButton variant="secondary" onClick={switchCamera} className="px-4 py-2.5 text-xs" icon={<SwitchCamera className="h-4 w-4" />}>
                      Flip camera
                    </PremiumButton>
                    <button type="button" onClick={stopCamera} className="ml-auto text-xs font-semibold text-slate-500 hover:text-rose-600">
                      Close viewfinder
                    </button>
                  </div>
                </div>
              )}

              {mediaDataUrl && !cameraActive && (
                <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 dark:border-neutral-700">
                  {mediaType === 'video' ? (
                    <video src={mediaDataUrl} controls className="h-56 w-full bg-black" />
                  ) : (
                    <img src={mediaDataUrl} alt="Captured civic evidence preview" className="h-56 w-full object-cover" />
                  )}
                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-slate-50/80 p-3 dark:border-neutral-700 dark:bg-neutral-950/60">
                    <span className="mr-auto text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" /> Ready to attach
                    </span>
                    <button
                      type="button"
                      onClick={() => void startCamera()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-[11px] font-semibold text-slate-700 dark:border-neutral-700 dark:text-slate-200"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Retake
                    </button>
                    <button
                      type="button"
                      onClick={removeMedia}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 py-2 text-[11px] font-semibold text-rose-700 dark:border-rose-900 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              )}

              {uploadProgress > 0 && uploadProgress < 100 && (
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-neutral-800">
                  <div className="progress-fill h-full bg-emerald-600" style={{ width: `${uploadProgress}%` }} />
                </div>
              )}
            </Reveal>

            {/* Description & Details */}
          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">2. Problem Details & Classification</h2>

            <div>
              <label htmlFor="cs-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Describe what you see (CivicSight AI can refine your title & department)
              </label>
              <textarea
                id="cs-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Example: Deep rainwater-filled pothole near Indiranagar 100ft Road metro stop causing two-wheeler skids."
                className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/60 p-3.5">
              <div>
                <p className="text-xs font-bold text-blue-900 dark:text-blue-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t(lang, 'aiAssistTitle')}</span>
                </p>
                <p className="text-[11px] text-blue-800/80 dark:text-blue-300/80">
                  Auto-detects category, checks photo quality, suggests department, and scans duplicates. All suggestions stay editable.
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleRunAI}
                className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {aiLoading ? 'Analyzing...' : 'Run AI Assist'}
              </button>
            </div>

            {aiError && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                {aiError} You can continue editing all fields manually below.
              </p>
            )}

            {aiResult && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30 p-3.5 text-xs space-y-1.5">
                <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                  AI Suggestions Applied ({aiResult.source === 'gemini' ? 'Gemini Vision & Text' : 'Duplicate Scanner'})
                </p>
                {aiResult.qualityWarning && <p className="text-amber-700 dark:text-amber-400">Quality Check: {aiResult.qualityWarning}</p>}
                {aiResult.duplicateCandidates.length > 0 && (
                  <div className="pt-1">
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      Possible Nearby Duplicates Detected ({aiResult.duplicateCandidates.length}):
                    </p>
                    <ul className="mt-1 space-y-1">
                      {aiResult.duplicateCandidates.map((d) => (
                        <li key={d.complaintId} className="font-mono-tabular text-[11px] text-slate-600 dark:text-slate-300">
                          {d.complaintId} — {d.title} ({d.wardName})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div>
              <label htmlFor="cs-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Report Title
              </label>
              <input
                id="cs-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Clear, concise headline of the civic problem"
                className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cs-cat" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Civic Category
                </label>
                <select
                  id="cs-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2.5 text-sm"
                >
                  {REPORT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cs-sev" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Severity Level
                </label>
                <select
                  id="cs-sev"
                  value={severity}
                  onChange={(e) => setSeverity(e.target.value as ReportSeverity)}
                  className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2.5 text-sm"
                >
                  {REPORT_SEVERITIES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Location & Privacy */}
          <div className="premium-card rounded-2xl border border-slate-200/70 dark:border-white/10 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">3. Bengaluru Ward, Location & Privacy</h2>
              <button
                type="button"
                onClick={() => handleAutoGPS(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
              >
                <Crosshair className="h-3.5 w-3.5" /> Detect GPS
              </button>
            </div>
            {gpsNotice && <p className="text-xs text-emerald-700 dark:text-emerald-400">{gpsNotice}</p>}

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cs-ward" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Ward & Zone
                </label>
                <select
                  id="cs-ward"
                  value={wardId}
                  onChange={(e) => setWardId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2.5 text-sm"
                >
                  {BENGALURU_WARDS.map((w) => (
                    <option key={w.id} value={w.id}>
                      Ward {w.number} — {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="cs-dept" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Responsible Department
                </label>
                <select
                  id="cs-dept"
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3 py-2.5 text-sm"
                >
                  {MUNICIPAL_DEPARTMENTS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cs-addr" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Street / Landmark
                </label>
                <input
                  id="cs-addr"
                  type="text"
                  value={addressLabel}
                  onChange={(e) => setAddressLabel(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label htmlFor="cs-tags" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Tags
                </label>
                <input
                  id="cs-tags"
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-neutral-700 bg-white dark:bg-neutral-950 px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50/50 p-3 text-xs font-medium text-slate-700 dark:border-emerald-900/60 dark:bg-emerald-950/20 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={tagLocation}
                  onChange={(event) => handleAutoGPS(event.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-700"
                />
                <MapPinned className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" />
                <span>Tag this report with my live GPS position (requested only after you opt in)</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isUrgent}
                  onChange={(e) => setIsUrgent(e.target.checked)}
                  className="rounded accent-red-600 w-4 h-4"
                />
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                <span>{t(lang, 'urgentOption')}</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="rounded accent-emerald-700 w-4 h-4"
                />
                <span>{t(lang, 'anonymousOption')}</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacyMaskedLocation}
                  onChange={(e) => setPrivacyMaskedLocation(e.target.checked)}
                  className="rounded accent-blue-600 w-4 h-4"
                />
                <Lock className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Protect exact residence coordinates publicly (show ward zone only)</span>
              </label>
            </div>
          </div>
        </div>

        {/* Right Summary & Preview Trigger */}
        <div className="space-y-4 lg:col-span-4">
          <Reveal className="glass-panel sticky top-20 space-y-4 rounded-[22px] p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Submission Readiness</h3>
              <span className="rounded-full bg-emerald-100 p-1.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-4 w-4" />
              </span>
            </div>
            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
              <p>City: <strong className="text-slate-900 dark:text-white">Bengaluru</strong></p>
              <p>Ward: <strong className="text-slate-900 dark:text-white">{selectedWard.name}</strong></p>
              <p>Department: <strong className="text-slate-900 dark:text-white">{selectedDept.name}</strong></p>
              <p>SLA Target: <strong className="font-mono-tabular text-slate-900 dark:text-white">{selectedDept.slaHours}h</strong></p>
              <p>Evidence: <strong className="text-slate-900 dark:text-white">{mediaDataUrl ? (mediaType === 'image' ? 'Photo attached' : 'Video attached') : 'Not added yet'}</strong></p>
              <p>Location: <strong className="text-slate-900 dark:text-white">{geoCoords ? 'GPS tagged' : 'Ward centroid'}</strong></p>
            </div>
            <div className="rounded-xl bg-slate-100/70 p-3 dark:bg-neutral-800/50">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                <span>Complete in 3 steps</span>
                <span>Review before publishing</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-neutral-700">
                <div className="progress-fill h-full rounded-full bg-gradient-to-r from-emerald-500 to-sky-500" style={{ width: mediaDataUrl ? '65%' : '35%' }} />
              </div>
            </div>
            <PremiumButton fullWidth onClick={() => onStepChange('civicsight-preview')} icon={<Eye className="h-4 w-4" />}>
              Preview Report
            </PremiumButton>
          </Reveal>
        </div>
      </div>
    </div>
  </div>
  );
};

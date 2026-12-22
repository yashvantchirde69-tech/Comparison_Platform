import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  serverTimestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import {
  aiToolSchema,
  aiModelSchema,
  aiPlanSchema,
  aiFeatureAvailabilitySchema,
} from '../lib/aiValidation';
import { AI_BASELINE_DATASET } from '../data/aiToolsCatalog';
import type {
  AiCatalogDataset,
  AiCatalogFetchResult,
  AiFeatureDef,
  AiModelRecord,
  AiPlanRecord,
  AiToolFeatureAvailability,
  AiToolRecord,
} from '../types/aiTools';

export const AI_COLLECTIONS = {
  tools: 'aiTools',
  models: 'aiModels',
  plans: 'aiPlans',
  features: 'aiFeatures',
  availability: 'aiToolFeatureAvailability',
  adminLogs: 'adminLogs',
} as const;

const CACHE_TTL_MS = 60_000;

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

let publicCache: CacheEntry<AiCatalogFetchResult> | null = null;
let inflightPublicRead: Promise<AiCatalogFetchResult> | null = null;

export function invalidateAiCatalogCache(): void {
  publicCache = null;
  inflightPublicRead = null;
}

function isPermissionDeniedError(err: unknown): boolean {
  if (!err) return false;
  const code =
    typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code ?? '') : '';
  const msg = err instanceof Error ? err.message : String(err);
  const combined = `${code} ${msg}`.toLowerCase();
  return combined.includes('permission-denied') || combined.includes('missing or insufficient permissions');
}

function formatAiWriteError(err: unknown, targetCollection: string): Error {
  if (isPermissionDeniedError(err)) {
    return new Error(
      `Firestore denied write access to "${targetCollection}". Your existing /firestore.rules file uses default-deny and does not yet allow the AI Tools collections. Review and deploy the proposed rule block in the completion report, or confirm you are signed in with an authorized admin account.`
    );
  }
  return err instanceof Error ? err : new Error('Failed to save AI Tools record in Firestore.');
}

function assertAuthorizedAdmin(isAdmin: boolean): { uid: string; email: string } {
  const currentUser = auth.currentUser;
  if (!currentUser || !isAdmin) {
    throw new Error('Admin authorization required. Please sign in with an authorized administrator account.');
  }
  return {
    uid: currentUser.uid,
    email: currentUser.email || 'admin',
  };
}

async function logAiAdminAction(
  adminUid: string,
  adminEmail: string,
  action: string,
  targetCollection: string,
  targetId: string,
  summary: string
): Promise<void> {
  try {
    const logRef = doc(collection(db, AI_COLLECTIONS.adminLogs));
    await setDoc(logRef, {
      adminUid,
      adminEmail,
      action,
      targetCollection,
      targetId,
      summary: summary.slice(0, 260),
      createdAt: serverTimestamp(),
    });
  } catch {
    // Best-effort audit log write so a secondary logging issue does not hide the primary outcome.
  }
}

function sortTools(tools: AiToolRecord[]): AiToolRecord[] {
  return [...tools].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.name.localeCompare(b.name));
}

function sortFeatures(features: AiFeatureDef[]): AiFeatureDef[] {
  return [...features].sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.name.localeCompare(b.name));
}

function cloneBaseline(): AiCatalogDataset {
  return {
    tools: AI_BASELINE_DATASET.tools.map((t) => ({ ...t })),
    models: AI_BASELINE_DATASET.models.map((m) => ({ ...m })),
    plans: AI_BASELINE_DATASET.plans.map((p) => ({ ...p })),
    features: AI_BASELINE_DATASET.features.map((f) => ({ ...f })),
    availability: AI_BASELINE_DATASET.availability.map((a) => ({ ...a })),
  };
}

/**
 * Fetches active AI Tools comparison data for public users.
 * Falls back transparently to the local verified baseline dataset when Firestore collections
 * are empty or blocked by the existing default-deny /firestore.rules configuration.
 */
export async function fetchPublicAiCatalog(force = false): Promise<AiCatalogFetchResult> {
  if (!force && publicCache && publicCache.expiresAt > Date.now()) {
    return publicCache.value;
  }
  if (!force && inflightPublicRead) {
    return inflightPublicRead;
  }

  const run = async (): Promise<AiCatalogFetchResult> => {
    try {
      const [toolsSnap, modelsSnap, plansSnap, featuresSnap, availSnap] = await Promise.all([
        getDocs(query(collection(db, AI_COLLECTIONS.tools), where('isActive', '==', true), limit(50))),
        getDocs(query(collection(db, AI_COLLECTIONS.models), where('isActive', '==', true), limit(100))),
        getDocs(query(collection(db, AI_COLLECTIONS.plans), where('isActive', '==', true), limit(200))),
        getDocs(query(collection(db, AI_COLLECTIONS.features), limit(60))),
        getDocs(query(collection(db, AI_COLLECTIONS.availability), limit(400))),
      ]);

      if (toolsSnap.empty) {
        return {
          dataset: cloneBaseline(),
          source: 'local-baseline',
          permissionDenied: false,
          statusNote:
            'Showing the verified local baseline catalog because the Firestore aiTools collection has not been seeded yet.',
        };
      }

      const tools = sortTools(
        toolsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AiToolRecord, 'id'>) }))
      );
      const activeToolIds = new Set(tools.map((t) => t.id));
      const models = modelsSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<AiModelRecord, 'id'>) }))
        .filter((m) => activeToolIds.has(m.toolId));
      const plans = plansSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<AiPlanRecord, 'id'>) }))
        .filter((p) => activeToolIds.has(p.toolId));
      const features = featuresSnap.empty
        ? cloneBaseline().features
        : sortFeatures(
            featuresSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AiFeatureDef, 'id'>) }))
          );
      const availability = availSnap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<AiToolFeatureAvailability, 'id'>) }))
        .filter((a) => activeToolIds.has(a.toolId));

      return {
        dataset: { tools, models, plans, features, availability },
        source: 'firestore',
        permissionDenied: false,
        statusNote: 'Loaded live from Cloud Firestore.',
      };
    } catch (err) {
      const denied = isPermissionDeniedError(err);
      return {
        dataset: cloneBaseline(),
        source: 'local-baseline',
        permissionDenied: denied,
        statusNote: denied
          ? 'Showing the verified local baseline catalog. Current /firestore.rules do not yet allow public reads on aiTools, aiModels, aiPlans, aiFeatures, and aiToolFeatureAvailability.'
          : 'Showing the verified local baseline catalog because Firestore could not be reached right now.',
      };
    }
  };

  inflightPublicRead = run()
    .then((result) => {
      publicCache = { value: result, expiresAt: Date.now() + CACHE_TTL_MS };
      inflightPublicRead = null;
      return result;
    })
    .catch((err) => {
      inflightPublicRead = null;
      throw err;
    });

  return inflightPublicRead;
}

/**
 * Fetches all AI Tools records (including inactive ones) for Admin Console management.
 */
export async function fetchAiCatalogForAdmin(): Promise<AiCatalogFetchResult> {
  try {
    const [toolsSnap, modelsSnap, plansSnap, featuresSnap, availSnap] = await Promise.all([
      getDocs(query(collection(db, AI_COLLECTIONS.tools), limit(100))),
      getDocs(query(collection(db, AI_COLLECTIONS.models), limit(200))),
      getDocs(query(collection(db, AI_COLLECTIONS.plans), limit(300))),
      getDocs(query(collection(db, AI_COLLECTIONS.features), limit(100))),
      getDocs(query(collection(db, AI_COLLECTIONS.availability), limit(500))),
    ]);

    if (toolsSnap.empty) {
      return {
        dataset: cloneBaseline(),
        source: 'local-baseline',
        permissionDenied: false,
        statusNote:
          'No documents exist yet in Firestore aiTools. Previewing baseline data — click "Initialize Missing Records" to seed safely without overwriting existing entries.',
      };
    }

    const tools = sortTools(
      toolsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AiToolRecord, 'id'>) }))
    );
    const models = modelsSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AiModelRecord, 'id'>),
    }));
    const plans = plansSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AiPlanRecord, 'id'>),
    }));
    const features = featuresSnap.empty
      ? cloneBaseline().features
      : sortFeatures(
          featuresSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AiFeatureDef, 'id'>) }))
        );
    const availability = availSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AiToolFeatureAvailability, 'id'>),
    }));

    return {
      dataset: { tools, models, plans, features, availability },
      source: 'firestore',
      permissionDenied: false,
      statusNote: 'Loaded live from Cloud Firestore (includes active and inactive records).',
    };
  } catch (err) {
    const denied = isPermissionDeniedError(err);
    return {
      dataset: cloneBaseline(),
      source: 'local-baseline',
      permissionDenied: denied,
      statusNote: denied
        ? 'Firestore read denied by existing /firestore.rules (default-deny). Previewing the verified local baseline dataset. Writes require updating /firestore.rules for the 5 AI Tools collections.'
        : 'Could not reach Cloud Firestore. Previewing the verified local baseline dataset.',
    };
  }
}

export interface SeedSummary {
  createdTools: number;
  createdModels: number;
  createdPlans: number;
  createdFeatures: number;
  createdAvailability: number;
  skippedExisting: number;
}

/**
 * Strictly idempotent initializer: checks getDoc on each record ID and ONLY creates missing
 * records so existing admin-edited Firestore documents are never overwritten or deleted.
 */
export async function seedAiCatalogIfMissing(
  isAdmin: boolean
): Promise<SeedSummary> {
  const admin = assertAuthorizedAdmin(isAdmin);
  const summary: SeedSummary = {
    createdTools: 0,
    createdModels: 0,
    createdPlans: 0,
    createdFeatures: 0,
    createdAvailability: 0,
    skippedExisting: 0,
  };

  try {
    const batch = writeBatch(db);
    let pendingWrites = 0;

    for (const tool of AI_BASELINE_DATASET.tools) {
      const ref = doc(db, AI_COLLECTIONS.tools, tool.id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        summary.skippedExisting += 1;
      } else {
        batch.set(ref, { ...tool, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        summary.createdTools += 1;
        pendingWrites += 1;
      }
    }

    for (const model of AI_BASELINE_DATASET.models) {
      const ref = doc(db, AI_COLLECTIONS.models, model.id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        summary.skippedExisting += 1;
      } else {
        batch.set(ref, { ...model, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        summary.createdModels += 1;
        pendingWrites += 1;
      }
    }

    for (const plan of AI_BASELINE_DATASET.plans) {
      const ref = doc(db, AI_COLLECTIONS.plans, plan.id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        summary.skippedExisting += 1;
      } else {
        batch.set(ref, { ...plan, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        summary.createdPlans += 1;
        pendingWrites += 1;
      }
    }

    for (const feature of AI_BASELINE_DATASET.features) {
      const ref = doc(db, AI_COLLECTIONS.features, feature.id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        summary.skippedExisting += 1;
      } else {
        batch.set(ref, { ...feature, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        summary.createdFeatures += 1;
        pendingWrites += 1;
      }
    }

    for (const row of AI_BASELINE_DATASET.availability) {
      const ref = doc(db, AI_COLLECTIONS.availability, row.id);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        summary.skippedExisting += 1;
      } else {
        batch.set(ref, { ...row, updatedAt: serverTimestamp() });
        summary.createdAvailability += 1;
        pendingWrites += 1;
      }
    }

    if (pendingWrites > 0) {
      await batch.commit();
      await logAiAdminAction(
        admin.uid,
        admin.email,
        'SEED_AI_CATALOG',
        AI_COLLECTIONS.tools,
        'baseline-v1',
        `Initialized ${pendingWrites} missing AI catalog records (${summary.skippedExisting} existing preserved).`
      );
      invalidateAiCatalogCache();
    }

    return summary;
  } catch (err) {
    throw formatAiWriteError(err, AI_COLLECTIONS.tools);
  }
}

export async function upsertAiTool(
  input: Omit<AiToolRecord, 'createdAt' | 'updatedAt'>,
  isNew: boolean,
  isAdmin: boolean
): Promise<void> {
  const admin = assertAuthorizedAdmin(isAdmin);
  const parsed = aiToolSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Invalid AI platform fields.');
  }

  try {
    const ref = doc(db, AI_COLLECTIONS.tools, parsed.data.id);
    await setDoc(
      ref,
      {
        ...parsed.data,
        ...(isNew ? { createdAt: serverTimestamp() } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: !isNew }
    );
    await logAiAdminAction(
      admin.uid,
      admin.email,
      isNew ? 'CREATE_AI_TOOL' : 'UPDATE_AI_TOOL',
      AI_COLLECTIONS.tools,
      parsed.data.id,
      `${isNew ? 'Added' : 'Updated'} AI platform "${parsed.data.name}".`
    );
    invalidateAiCatalogCache();
  } catch (err) {
    throw formatAiWriteError(err, AI_COLLECTIONS.tools);
  }
}

export async function setAiToolActive(
  toolId: string,
  toolName: string,
  isActive: boolean,
  isAdmin: boolean
): Promise<void> {
  const admin = assertAuthorizedAdmin(isAdmin);
  try {
    await updateDoc(doc(db, AI_COLLECTIONS.tools, toolId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
    await logAiAdminAction(
      admin.uid,
      admin.email,
      isActive ? 'ACTIVATE_AI_TOOL' : 'DEACTIVATE_AI_TOOL',
      AI_COLLECTIONS.tools,
      toolId,
      `${isActive ? 'Activated' : 'Deactivated'} AI platform "${toolName}".`
    );
    invalidateAiCatalogCache();
  } catch (err) {
    throw formatAiWriteError(err, AI_COLLECTIONS.tools);
  }
}

export async function deleteAiTool(
  toolId: string,
  toolName: string,
  isAdmin: boolean
): Promise<void> {
  const admin = assertAuthorizedAdmin(isAdmin);
  try {
    await deleteDoc(doc(db, AI_COLLECTIONS.tools, toolId));
    await logAiAdminAction(
      admin.uid,
      admin.email,
      'DELETE_AI_TOOL',
      AI_COLLECTIONS.tools,
      toolId,
      `Deleted AI platform "${toolName}".`
    );
    invalidateAiCatalogCache();
  } catch (err) {
    throw formatAiWriteError(err, AI_COLLECTIONS.tools);
  }
}

export async function upsertAiModel(
  input: AiModelRecord,
  isNew: boolean,
  isAdmin: boolean
): Promise<void> {
  const admin = assertAuthorizedAdmin(isAdmin);
  const parsed = aiModelSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Invalid AI model fields.');
  }

  try {
    const ref = doc(db, AI_COLLECTIONS.models, parsed.data.id);
    await setDoc(
      ref,
      {
        ...parsed.data,
        ...(isNew ? { createdAt: serverTimestamp() } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: !isNew }
    );
    await logAiAdminAction(
      admin.uid,
      admin.email,
      isNew ? 'CREATE_AI_MODEL' : 'UPDATE_AI_MODEL',
      AI_COLLECTIONS.models,
      parsed.data.id,
      `${isNew ? 'Added' : 'Updated'} model "${parsed.data.modelName}".`
    );
    invalidateAiCatalogCache();
  } catch (err) {
    throw formatAiWriteError(err, AI_COLLECTIONS.models);
  }
}

export async function deleteAiModel(
  modelId: string,
  modelName: string,
  isAdmin: boolean
): Promise<void> {
  const admin = assertAuthorizedAdmin(isAdmin);
  try {
    await deleteDoc(doc(db, AI_COLLECTIONS.models, modelId));
    await logAiAdminAction(
      admin.uid,
      admin.email,
      'DELETE_AI_MODEL',
      AI_COLLECTIONS.models,
      modelId,
      `Deleted model "${modelName}".`
    );
    invalidateAiCatalogCache();
  } catch (err) {
    throw formatAiWriteError(err, AI_COLLECTIONS.models);
  }
}

export async function upsertAiPlan(
  input: AiPlanRecord,
  isNew: boolean,
  isAdmin: boolean
): Promise<void> {
  const admin = assertAuthorizedAdmin(isAdmin);
  const parsed = aiPlanSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Invalid AI plan fields.');
  }

  try {
    const ref = doc(db, AI_COLLECTIONS.plans, parsed.data.id);
    await setDoc(
      ref,
      {
        ...parsed.data,
        ...(isNew ? { createdAt: serverTimestamp() } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: !isNew }
    );
    await logAiAdminAction(
      admin.uid,
      admin.email,
      isNew ? 'CREATE_AI_PLAN' : 'UPDATE_AI_PLAN',
      AI_COLLECTIONS.plans,
      parsed.data.id,
      `${isNew ? 'Added' : 'Updated'} plan "${parsed.data.planName}" (${parsed.data.planType}).`
    );
    invalidateAiCatalogCache();
  } catch (err) {
    throw formatAiWriteError(err, AI_COLLECTIONS.plans);
  }
}

export async function deleteAiPlan(
  planId: string,
  planName: string,
  isAdmin: boolean
): Promise<void> {
  const admin = assertAuthorizedAdmin(isAdmin);
  try {
    await deleteDoc(doc(db, AI_COLLECTIONS.plans, planId));
    await logAiAdminAction(
      admin.uid,
      admin.email,
      'DELETE_AI_PLAN',
      AI_COLLECTIONS.plans,
      planId,
      `Deleted plan "${planName}".`
    );
    invalidateAiCatalogCache();
  } catch (err) {
    throw formatAiWriteError(err, AI_COLLECTIONS.plans);
  }
}

export async function upsertAiFeatureAvailability(
  input: AiToolFeatureAvailability,
  isAdmin: boolean
): Promise<void> {
  const admin = assertAuthorizedAdmin(isAdmin);
  const parsed = aiFeatureAvailabilitySchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message || 'Invalid feature availability fields.');
  }

  try {
    const ref = doc(db, AI_COLLECTIONS.availability, parsed.data.id);
    await setDoc(
      ref,
      {
        ...parsed.data,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    await logAiAdminAction(
      admin.uid,
      admin.email,
      'UPDATE_AI_FEATURE_AVAILABILITY',
      AI_COLLECTIONS.availability,
      parsed.data.id,
      `Updated feature "${parsed.data.featureId}" for "${parsed.data.toolId}" to ${parsed.data.status}.`
    );
    invalidateAiCatalogCache();
  } catch (err) {
    throw formatAiWriteError(err, AI_COLLECTIONS.availability);
  }
}

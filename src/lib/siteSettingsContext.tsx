/**
 * @fileoverview Provider component subscribing to live Firestore `siteSettings`
 * docs (`business` contact info and `policy` cancellation limits), falling back
 * to defaults whenever a document has not yet been saved by the admin.
 */
import { useEffect, useState, type ReactNode } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { CANCEL_POLICY } from "./cancelPolicy";
import { ALL_PAYMENT_METHODS } from "./orderMeta";
import { db } from "./firebase";
import {
  DEFAULT_BUSINESS_INFO,
  DEFAULT_OPERATIONS_SETTINGS,
  SiteSettingsContext,
} from "./siteSettings";
import type {
  BlockedDateEntry,
  BusinessInfo,
  CancelPolicySettings,
  CustomOptionsMap,
  EnabledPaymentMethod,
  OperationsSettings,
  ScheduleOverrideRule,
  ScheduleRecurrence,
} from "../types/settings";

/** Provides live `businessInfo`, `policy`, `blockedDates`, and `operations` across the app. */
export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [businessInfo, setBusinessInfo] = useState<BusinessInfo>(
    DEFAULT_BUSINESS_INFO,
  );
  const [policy, setPolicy] = useState<CancelPolicySettings>(CANCEL_POLICY);
  const [blockedDates, setBlockedDates] = useState<BlockedDateEntry[]>([]);
  const [operations, setOperations] = useState<OperationsSettings>(
    DEFAULT_OPERATIONS_SETTINGS,
  );
  const [scheduleRules, setScheduleRules] = useState<ScheduleOverrideRule[]>(
    [],
  );
  const [customOptions, setCustomOptions] = useState<CustomOptionsMap>({});
  const [loadedFlags, setLoadedFlags] = useState({
    business: false,
    policy: false,
    availability: false,
    operations: false,
    schedules: false,
    customOptions: false,
  });

  useEffect(() => {
    const unsubBusiness = onSnapshot(
      doc(db, "siteSettings", "business"),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as Partial<BusinessInfo>;
          setBusinessInfo({
            businessName: d.businessName?.trim() || "Local Catering",
            logoDataUrl: typeof d.logoDataUrl === "string" ? d.logoDataUrl : "",
            phone: d.phone?.trim() || "",
            email: d.email?.trim() || "",
            pickupArea: d.pickupArea?.trim() || "",
            hours: d.hours?.trim() || "",
            note: d.note?.trim() || "",
          });
        } else {
          setBusinessInfo(DEFAULT_BUSINESS_INFO);
        }
        setLoadedFlags((prev) => ({ ...prev, business: true }));
      },
      () => {
        // Fall back quietly to defaults if rules haven't been published yet.
        setLoadedFlags((prev) => ({ ...prev, business: true }));
      },
    );

    const unsubPolicy = onSnapshot(
      doc(db, "siteSettings", "policy"),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as Partial<CancelPolicySettings>;
          const validModes = ["before_accept_only", "hybrid", "call_only"];
          setPolicy({
            cancelMode:
              typeof d.cancelMode === "string" &&
              validModes.includes(d.cancelMode)
                ? (d.cancelMode as CancelPolicySettings["cancelMode"])
                : CANCEL_POLICY.cancelMode,
            maxSelfCancelTotal:
              typeof d.maxSelfCancelTotal === "number" &&
              d.maxSelfCancelTotal > 0
                ? d.maxSelfCancelTotal
                : CANCEL_POLICY.maxSelfCancelTotal,
            minHoursBeforeEventForSelfCancel:
              typeof d.minHoursBeforeEventForSelfCancel === "number" &&
              d.minHoursBeforeEventForSelfCancel >= 0
                ? d.minHoursBeforeEventForSelfCancel
                : CANCEL_POLICY.minHoursBeforeEventForSelfCancel,
            homeKitchenNotice:
              typeof d.homeKitchenNotice === "string"
                ? d.homeKitchenNotice.trim()
                : "",
            customPolicyNote:
              typeof d.customPolicyNote === "string"
                ? d.customPolicyNote.trim()
                : "",
          });
        } else {
          setPolicy(CANCEL_POLICY);
        }
        setLoadedFlags((prev) => ({ ...prev, policy: true }));
      },
      () => {
        setLoadedFlags((prev) => ({ ...prev, policy: true }));
      },
    );

    const unsubAvailability = onSnapshot(
      doc(db, "siteSettings", "availability"),
      (snap) => {
        if (snap.exists()) {
          const raw = (snap.data() as { blockedDates?: unknown }).blockedDates;
          const cleaned: BlockedDateEntry[] = Array.isArray(raw)
            ? raw
                .filter(
                  (entry): entry is BlockedDateEntry =>
                    Boolean(entry) &&
                    typeof entry === "object" &&
                    typeof (entry as BlockedDateEntry).date === "string" &&
                    /^\d{4}-\d{2}-\d{2}$/.test(
                      (entry as BlockedDateEntry).date,
                    ),
                )
                .map((entry) => ({
                  date: entry.date,
                  reason:
                    typeof entry.reason === "string" ? entry.reason.trim() : "",
                }))
                .sort((a, b) => a.date.localeCompare(b.date))
            : [];
          setBlockedDates(cleaned);
        } else {
          setBlockedDates([]);
        }
        setLoadedFlags((prev) => ({ ...prev, availability: true }));
      },
      () => {
        setLoadedFlags((prev) => ({ ...prev, availability: true }));
      },
    );

    const unsubOperations = onSnapshot(
      doc(db, "siteSettings", "operations"),
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as Partial<OperationsSettings>;
          const rawMethods = Array.isArray(d.acceptedPaymentMethods)
            ? d.acceptedPaymentMethods.filter((m): m is EnabledPaymentMethod =>
                ALL_PAYMENT_METHODS.includes(m as EnabledPaymentMethod),
              )
            : DEFAULT_OPERATIONS_SETTINGS.acceptedPaymentMethods;

          setOperations({
            deliveryFee:
              typeof d.deliveryFee === "number" && d.deliveryFee >= 0
                ? d.deliveryFee
                : DEFAULT_OPERATIONS_SETTINGS.deliveryFee,
            freeDeliveryOver:
              typeof d.freeDeliveryOver === "number" && d.freeDeliveryOver >= 0
                ? d.freeDeliveryOver
                : DEFAULT_OPERATIONS_SETTINGS.freeDeliveryOver,
            deliveryMinOrder:
              typeof d.deliveryMinOrder === "number" && d.deliveryMinOrder >= 0
                ? d.deliveryMinOrder
                : DEFAULT_OPERATIONS_SETTINGS.deliveryMinOrder,
            defaultLeadTimeDays:
              typeof d.defaultLeadTimeDays === "number" &&
              d.defaultLeadTimeDays >= 0
                ? d.defaultLeadTimeDays
                : DEFAULT_OPERATIONS_SETTINGS.defaultLeadTimeDays,
            maxOrdersPerDay:
              typeof d.maxOrdersPerDay === "number" && d.maxOrdersPerDay >= 0
                ? d.maxOrdersPerDay
                : DEFAULT_OPERATIONS_SETTINGS.maxOrdersPerDay,
            acceptedPaymentMethods:
              rawMethods.length > 0
                ? rawMethods
                : DEFAULT_OPERATIONS_SETTINGS.acceptedPaymentMethods,
            paymentInstructions:
              typeof d.paymentInstructions === "string"
                ? d.paymentInstructions.trim()
                : DEFAULT_OPERATIONS_SETTINGS.paymentInstructions,
            announcementEnabled: Boolean(d.announcementEnabled),
            announcementMessage:
              typeof d.announcementMessage === "string"
                ? d.announcementMessage.trim()
                : "",
            pauseNewOrders: Boolean(d.pauseNewOrders),
            taxRatePercent:
              typeof d.taxRatePercent === "number" && d.taxRatePercent >= 0
                ? d.taxRatePercent
                : DEFAULT_OPERATIONS_SETTINGS.taxRatePercent,
            taxAppliesTo:
              d.taxAppliesTo === "all_items" ||
              d.taxAppliesTo === "taxable_items_only"
                ? d.taxAppliesTo
                : DEFAULT_OPERATIONS_SETTINGS.taxAppliesTo,
            taxDeliveryFee: Boolean(d.taxDeliveryFee),
            receiptFooterNote:
              typeof d.receiptFooterNote === "string"
                ? d.receiptFooterNote.trim()
                : DEFAULT_OPERATIONS_SETTINGS.receiptFooterNote,
            enableCustomerDietaryPrefs:
              typeof d.enableCustomerDietaryPrefs === "boolean"
                ? d.enableCustomerDietaryPrefs
                : DEFAULT_OPERATIONS_SETTINGS.enableCustomerDietaryPrefs,
            enableSpiceLevelSlider:
              typeof d.enableSpiceLevelSlider === "boolean"
                ? d.enableSpiceLevelSlider
                : DEFAULT_OPERATIONS_SETTINGS.enableSpiceLevelSlider,
          });
        } else {
          setOperations(DEFAULT_OPERATIONS_SETTINGS);
        }
        setLoadedFlags((prev) => ({ ...prev, operations: true }));
      },
      () => {
        setLoadedFlags((prev) => ({ ...prev, operations: true }));
      },
    );

    const validRecurrences: ScheduleRecurrence[] = [
      "once",
      "weekly",
      "monthly",
      "yearly",
    ];
    const unsubSchedules = onSnapshot(
      doc(db, "siteSettings", "schedules"),
      (snap) => {
        if (snap.exists()) {
          const raw = (snap.data() as { rules?: unknown }).rules;
          const cleaned: ScheduleOverrideRule[] = Array.isArray(raw)
            ? raw
                .filter(
                  (entry): entry is ScheduleOverrideRule =>
                    Boolean(entry) &&
                    typeof entry === "object" &&
                    typeof (entry as ScheduleOverrideRule).id === "string" &&
                    typeof (entry as ScheduleOverrideRule).name === "string" &&
                    validRecurrences.includes(
                      (entry as ScheduleOverrideRule).recurrence,
                    ),
                )
                .map((entry) => ({
                  ...entry,
                  enabled: entry.enabled !== false,
                  operationsOverrides: entry.operationsOverrides || {},
                  policyOverrides: entry.policyOverrides || {},
                }))
            : [];
          setScheduleRules(cleaned);
        } else {
          setScheduleRules([]);
        }
        setLoadedFlags((prev) => ({ ...prev, schedules: true }));
      },
      () => {
        setLoadedFlags((prev) => ({ ...prev, schedules: true }));
      },
    );

    const unsubCustomOptions = onSnapshot(
      doc(db, "siteSettings", "customOptions"),
      (snap) => {
        if (snap.exists()) {
          const rawLists = (snap.data() as { lists?: unknown }).lists;
          const cleaned: CustomOptionsMap = {};
          if (rawLists && typeof rawLists === "object") {
            for (const [k, val] of Object.entries(
              rawLists as Record<string, unknown>,
            )) {
              if (Array.isArray(val)) {
                cleaned[k as keyof CustomOptionsMap] = val
                  .filter((item): item is string => typeof item === "string")
                  .map((item) => item.trim())
                  .filter(Boolean);
              }
            }
          }
          setCustomOptions(cleaned);
        } else {
          setCustomOptions({});
        }
        setLoadedFlags((prev) => ({ ...prev, customOptions: true }));
      },
      () => {
        setLoadedFlags((prev) => ({ ...prev, customOptions: true }));
      },
    );

    return () => {
      unsubBusiness();
      unsubPolicy();
      unsubAvailability();
      unsubOperations();
      unsubSchedules();
      unsubCustomOptions();
    };
  }, []);

  return (
    <SiteSettingsContext.Provider
      value={{
        businessInfo,
        policy,
        blockedDates,
        operations,
        scheduleRules,
        customOptions,
        loading:
          !loadedFlags.business ||
          !loadedFlags.policy ||
          !loadedFlags.availability ||
          !loadedFlags.operations ||
          !loadedFlags.schedules ||
          !loadedFlags.customOptions,
      }}
    >
      {children}
    </SiteSettingsContext.Provider>
  );
}

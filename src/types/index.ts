export type UserRole = 'individual' | 'business' | 'recycler' | 'collector' | 'admin';

export type AccountStatus = 'active' | 'pending' | 'suspended';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization?: string;
  phone?: string;
  location: string;
  status: AccountStatus;
  verified: boolean;
  ecoPoints: number;
  avatarInitials: string;
  joinedAt: string;
}

export interface AuthSession {
  user: User;
  token: string;
  expiresAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
  role?: UserRole;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: UserRole;
  organization?: string;
  location: string;
  phone?: string;
}

export type ListingCategory =
  | 'Smartphones'
  | 'Laptops'
  | 'Desktop computers'
  | 'Tablets'
  | 'Televisions'
  | 'Printers'
  | 'Home appliances'
  | 'Accessories'
  | 'Cables and components'
  | 'Laptops & Computers'
  | 'Smartphones & Tablets'
  | 'Enterprise Servers'
  | 'Batteries & Power'
  | 'Monitors & Peripherals'
  | 'Networking Gear';

export type DeviceCondition = 'Working' | 'Refurbishable' | 'Parts Only' | 'Scrap / Raw Material';

export type ListingStatus =
  | 'Active'
  | 'Pending Pickup'
  | 'In Transit'
  | 'Processing'
  | 'Completed'
  | 'Draft';

export interface Listing {
  id: string;
  title: string;
  brand: string;
  category: ListingCategory;
  condition: DeviceCondition;
  quantity: number;
  estimatedWeightKg: number;
  estimatedValueUsd: number;
  aiValuationRange: string;
  co2SavedKg: number;
  location: string;
  sellerName: string;
  sellerRole: 'individual' | 'business';
  status: ListingStatus;
  imageUrl: string;
  createdAt: string;
  description: string;
  hazardousComponents: string[];
}

export interface RecyclerProfile {
  id: string;
  name: string;
  tagline: string;
  address: string;
  location: string;
  rating: number;
  reviewCount: number;
  certifications: string[];
  specialties: ListingCategory[];
  acceptedElectronics: string[];
  processedTons: number;
  verified: boolean;
  isDemoPartner: boolean;
  pickupRadiusKm: number;
  turnaroundDays: number;
  imageUrl: string;
  description: string;
  coordinates: { lat: number; lng: number };
}

export interface CategoryShowcaseItem {
  id: string;
  title: string;
  categoryFilter: string;
  description: string;
  imageUrl: string;
  avgRecoveryNote: string;
}

export interface TestimonialItem {
  id: string;
  name: string;
  role: string;
  location: string;
  quote: string;
  isIllustrative: boolean;
}

export interface Offer {
  id: string;
  listingId: string;
  listingTitle: string;
  recyclerName: string;
  amountUsd: number;
  ecoBonusPoints: number;
  status: 'Pending' | 'Accepted' | 'Declined' | 'Countered';
  validUntil: string;
  pickupIncluded: boolean;
}

export interface Order {
  id: string;
  listingId: string;
  listingTitle: string;
  counterparty: string;
  amountUsd: number;
  weightKg: number;
  status: 'Confirmed' | 'Pickup Scheduled' | 'In Processing' | 'Completed' | 'Disputed';
  createdAt: string;
  certificateId?: string;
}

export interface PickupTask {
  id: string;
  orderId: string;
  deviceSummary: string;
  pickupAddress: string;
  destinationFacility: string;
  scheduledDate: string;
  timeWindow: string;
  weightKg: number;
  payoutUsd: number;
  status: 'Assigned' | 'En Route' | 'Collected' | 'Delivered';
}

export interface Certificate {
  id: string;
  title: string;
  orderId: string;
  issuedTo: string;
  recyclerName: string;
  weightKg: number;
  co2OffsetKg: number;
  issuedDate: string;
  standard: string;
  status: 'Verified' | 'Pending Audit';
}

export type NotificationCategory =
  | 'New Offer'
  | 'Offer Accepted'
  | 'Pickup Scheduled'
  | 'Pickup Completed'
  | 'Processing Update'
  | 'Certificate Ready'
  | 'Account Verification';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'info' | 'success' | 'warning';
  category?: NotificationCategory;
}

export interface BulkDisposalRequest {
  id: string;
  organizationName: string;
  organizationType: string;
  contactPerson: string;
  email: string;
  phone: string;
  deviceCount: number;
  wasteCategories: string[];
  estimatedWeightKg: number;
  pickupAddress: string;
  preferredDate: string;
  additionalDetails: string;
  status: 'Submitted' | 'Reviewing' | 'Scheduled';
  createdAt: string;
}

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

export interface AwarenessArticle {
  id: string;
  title: string;
  category: string;
  readTime: string;
  summary: string;
  publishedAt: string;
  imageUrl: string;
}

export interface ComplaintTicket {
  id: string;
  subject: string;
  submittedBy: string;
  role: UserRole;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'Investigating' | 'Resolved';
  createdAt: string;
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export type DisposalPreference =
  | 'Sell'
  | 'Donate'
  | 'Exchange'
  | 'Recycle'
  | 'Repair/Refurbish';

export type UserListingStatus =
  | 'Active'
  | 'Pending'
  | 'Accepted'
  | 'Completed'
  | 'Rejected';

export type UserListingCategory =
  | 'Smartphone'
  | 'Laptop'
  | 'Desktop'
  | 'Tablet'
  | 'TV'
  | 'Printer'
  | 'Home appliances'
  | 'Accessories'
  | 'Other electronics';

export interface UserListing {
  id: string;
  productName: string;
  category: UserListingCategory;
  brand: string;
  model: string;
  purchaseYear: number;
  productAgeYears: number;
  quantity: number;
  workingCondition: 'Working' | 'Minor Issues' | 'Non-Working' | 'Damaged / Parts Only';
  damageDescription: string;
  images: string[];
  disposalPreference: DisposalPreference;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  pickupPreference: 'Doorstep Pickup' | 'Drop-off at Center';
  estimatedMinUsd: number;
  estimatedMaxUsd: number;
  estimatedWeightKg: number;
  status: UserListingStatus;
  createdAt: string;
}

export interface UserOffer {
  id: string;
  listingId: string;
  listingName: string;
  recyclerId: string;
  recyclerName: string;
  isVerifiedBusiness: boolean;
  offeredPriceUsd: number;
  acceptedCategory: string;
  distanceKm: number;
  estimatedPickupTime: string;
  rating: number;
  expiresAt: string;
  status: 'Pending' | 'Accepted' | 'Rejected';
}

export type OrderTimelineStageKey =
  | 'listing_submitted'
  | 'offer_received'
  | 'offer_accepted'
  | 'pickup_scheduled'
  | 'product_collected'
  | 'product_inspected'
  | 'processing'
  | 'completed';

export interface OrderTimelineStep {
  key: OrderTimelineStageKey;
  label: string;
  description: string;
  confirmed: boolean;
  confirmedAt?: string;
}

export interface UserOrder {
  id: string;
  listingId: string;
  productName: string;
  category: UserListingCategory;
  recyclerId: string;
  recyclerName: string;
  acceptedPriceUsd: number;
  pickupDate: string;
  weightKg: number;
  disposalOutcome: 'Reused' | 'Refurbished' | 'Recycled';
  status:
    | 'Offer Accepted'
    | 'Pickup Scheduled'
    | 'Collected'
    | 'Inspected'
    | 'In Processing'
    | 'Completed';
  recyclerConfirmedProcessing: boolean;
  createdAt: string;
  timeline: OrderTimelineStep[];
  certificateId?: string;
}

export interface UserPickup {
  id: string;
  orderId: string;
  productName: string;
  recyclerName: string;
  date: string;
  timeSlot: string;
  pickupAddress: string;
  contactName: string;
  contactPhone: string;
  specialInstructions: string;
  status: 'Scheduled' | 'Rescheduled' | 'Completed' | 'Cancelled';
}

export interface UserAddress {
  id: string;
  label: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault: boolean;
}

export interface RewardHistoryEntry {
  id: string;
  title: string;
  pointsDelta: number;
  type: 'Earned' | 'Redeemed' | 'Referral';
  date: string;
  note: string;
}

export interface UserSupportComplaint {
  id: string;
  subject: string;
  orderOrListingRef: string;
  category: 'Pickup Delay' | 'Pricing Dispute' | 'Certificate Issue' | 'App / Account' | 'Other';
  description: string;
  status: 'Open' | 'In Review' | 'Resolved';
  createdAt: string;
}

export interface UserAccountSettings {
  businessName: string;
  businessTaxId: string;
  notifyOffersEmail: boolean;
  notifyPickupSms: boolean;
  notifyImpactDigest: boolean;
  language: 'English (US)' | 'English (UK)' | 'Spanish' | 'Hindi';
  twoFactorEnabled: boolean;
}

export interface UserActivityItem {
  id: string;
  title: string;
  timestamp: string;
  category: 'listing' | 'offer' | 'pickup' | 'reward' | 'order';
}

export interface RecyclerAvailableListing {
  id: string;
  productName: string;
  category: UserListingCategory;
  brand: string;
  model: string;
  workingCondition: 'Working' | 'Minor Issues' | 'Non-Working' | 'Damaged / Parts Only';
  damageDescription: string;
  productAgeYears: number;
  quantity: number;
  userLocation: string;
  userName: string;
  userContact: string;
  estimatedValueUsd: number;
  weightKg: number;
  listingDate: string;
  imageUrl: string;
}

export type RecyclerOfferStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'Expired'
  | 'Withdrawn';

export interface RecyclerSentOffer {
  id: string;
  listingId: string;
  productName: string;
  userName: string;
  offeredAmountUsd: number;
  acceptedQuantity: number;
  pickupAvailability: string;
  expectedPickupDate: string;
  submittedDate: string;
  offerStatus: RecyclerOfferStatus;
  expiryDate: string;
  additionalConditions: string;
  messageToUser: string;
}

export interface RecyclerAcceptedOrder {
  id: string;
  listingId: string;
  productName: string;
  category: UserListingCategory;
  brand: string;
  model: string;
  quantity: number;
  weightKg: number;
  customerName: string;
  customerContact: string;
  pickupLocation: string;
  acceptedAmountUsd: number;
  pickupSchedule: string;
  orderStatus:
    | 'Confirmed'
    | 'Pickup Scheduled'
    | 'Collected'
    | 'In Inspection'
    | 'Processing'
    | 'Completed';
}

export type RecyclerPickupStatus =
  | 'Pending Confirmation'
  | 'Confirmed'
  | 'Assigned'
  | 'Rescheduled'
  | 'Collected'
  | 'Cancelled';

export interface RecyclerPickupItem {
  id: string;
  orderId: string;
  productName: string;
  customerName: string;
  customerContact: string;
  pickupLocation: string;
  scheduledDate: string;
  timeSlot: string;
  assignedCollector: string;
  status: RecyclerPickupStatus;
  cancelReason?: string;
}

export type ProcessingStream = 'Reusable' | 'Refurbishable' | 'Recyclable';

export type ProcessingSubStage =
  | 'Working electronics'
  | 'Ready for resale'
  | 'Repairable electronics'
  | 'Under repair'
  | 'Refurbishment completed'
  | 'Non-repairable electronics'
  | 'Awaiting authorized processing'
  | 'Sent for recycling'
  | 'Processing confirmed';

export interface RecyclerProcessingItem {
  id: string;
  orderId: string;
  productName: string;
  category: UserListingCategory;
  quantity: number;
  measuredWeightKg: number;
  stream: ProcessingStream;
  subStage: ProcessingSubStage;
  processingNotes: string;
  evidenceFiles: string[];
  confirmedCompleted: boolean;
  completedAt?: string;
}

export interface RecyclerAcknowledgementCertificate {
  certificateNumber: string;
  orderNumber: string;
  productName: string;
  productCategory: UserListingCategory;
  quantityOrWeight: string;
  processingType: ProcessingStream;
  completionDate: string;
  recyclerName: string;
  recyclerAddress: string;
  recyclerRegNo: string;
}

export interface RecyclerBusinessProfile {
  businessName: string;
  logoUrl: string;
  address: string;
  phone: string;
  email: string;
  registrationNumber: string;
  cpcbRegistrationNumber: string;
  acceptedCategories: UserListingCategory[];
  serviceAreas: string[];
  description: string;
}

export type RecyclerVerificationStatus =
  | 'Not submitted'
  | 'Under review'
  | 'Verified'
  | 'Rejected'
  | 'Expired';

export interface RecyclerVerificationDocument {
  id: string;
  docType: string;
  fileName: string;
  uploadedAt: string;
}

export interface RecyclerVerificationState {
  status: RecyclerVerificationStatus;
  adminVerified: boolean;
  documents: RecyclerVerificationDocument[];
  reviewNote: string;
}

export interface RecyclerAccountSettings {
  accountEmail: string;
  primaryContactName: string;
  notifyNewListings: boolean;
  notifyOfferUpdates: boolean;
  notifyPickupAlerts: boolean;
  payoutMethod: 'ACH / Bank Transfer' | 'Wire Transfer' | 'Escrow Balance';
  bankAccountMasked: string;
  taxOrGstId: string;
  twoFactorEnabled: boolean;
}

export type CollectorAssignmentStatus =
  | 'Pending'
  | 'Accepted'
  | 'Rescheduled'
  | 'Completed'
  | 'Customer Unavailable'
  | 'Product Unavailable'
  | 'Pickup Failed'
  | 'Rejected'
  | 'Cancelled';

export interface CollectorVerificationRecord {
  orderIdConfirmed: boolean;
  capturedImageUrl?: string;
  confirmedQuantity: number;
  pickupCondition: 'Intact / As Listed' | 'Minor Wear' | 'Damaged' | 'Battery Swollen / Hazard';
  collectionNotes: string;
  customerConfirmationName: string;
  outcome:
    | 'Pickup completed'
    | 'Customer unavailable'
    | 'Product unavailable'
    | 'Pickup failed';
  failureReason?: string;
  verifiedAt: string;
}

export interface CollectorAssignment {
  id: string;
  orderId: string;
  productName: string;
  quantity: number;
  weightKg: number;
  customerName: string;
  pickupAddress: string;
  contactNumber: string;
  scheduledDate: string;
  timeSlot: string;
  recyclerName: string;
  recyclerAddress: string;
  distanceKm: number;
  payoutUsd: number;
  coordinates: { lat: number; lng: number };
  recyclerCoordinates: { lat: number; lng: number };
  status: CollectorAssignmentStatus;
  rejectionReason?: string;
  verification?: CollectorVerificationRecord;
}

export interface CollectorNotification {
  id: string;
  title: string;
  message: string;
  category: 'Assignment' | 'Schedule' | 'Pickup';
  timestamp: string;
  read: boolean;
}

export interface CollectorPayoutItem {
  id: string;
  assignmentId: string;
  orderId: string;
  productName: string;
  completedDate: string;
  amountUsd: number;
  status: 'Paid (Demo)' | 'Pending (Demo)';
}

export interface CollectorPartnerProfile {
  name: string;
  profileImageUrl: string;
  phone: string;
  serviceArea: string;
  assignedRecycler: string;
  verificationStatus: 'Verified' | 'Pending Review';
  vehicleType: string;
}

export interface CollectorPartnerSettings {
  pushNewAssignments: boolean;
  smsScheduleChanges: boolean;
  preferredMapsApp: 'Google Maps' | 'Apple Maps' | 'Waze';
  vehicleCapacityKg: number;
  twoFactorEnabled: boolean;
}

export interface AdminManagedUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  accountType: 'Individual' | 'Business';
  location: string;
  registrationDate: string;
  status: 'Active' | 'Suspended';
}

export interface AdminManagedRecycler {
  id: string;
  businessName: string;
  contactName: string;
  phone: string;
  email: string;
  location: string;
  registrationStatus: 'Complete' | 'Incomplete';
  verificationStatus: 'Not submitted' | 'Under review' | 'Verified' | 'Rejected' | 'Expired';
  acceptedCategories: string[];
  registrationNumber: string;
  cpcbNumber: string;
  documents: Array<{ id: string; docType: string; fileName: string; uploadedAt: string }>;
  expiryDate?: string;
  rejectionReason?: string;
  monthlyVolumeKg: number;
  completionRatePct: number;
}

export interface AdminManagedCollector {
  id: string;
  name: string;
  phone: string;
  assignedRecycler: string;
  serviceArea: string;
  completedPickups: number;
  verificationStatus: 'Pending' | 'Verified' | 'Suspended';
  recentActivity: string;
}

export interface AdminManagedListing {
  id: string;
  title: string;
  category: UserListingCategory;
  brand: string;
  userName: string;
  userEmail: string;
  location: string;
  estimatedValueUsd: number;
  weightKg: number;
  imageUrl: string;
  status: 'Pending Review' | 'Approved' | 'Rejected' | 'Removed';
  moderationReason?: string;
  createdAt: string;
}

export interface AdminManagedOffer {
  id: string;
  listingId: string;
  recyclerName: string;
  offeredPriceUsd: number;
  submittedDate: string;
  status: 'Pending' | 'Accepted' | 'Rejected' | 'Flagged';
  suspiciousNote?: string;
}

export interface AdminManagedOrder {
  id: string;
  userName: string;
  recyclerName: string;
  productName: string;
  category: UserListingCategory;
  transactionValueUsd: number;
  pickupStatus: 'Scheduled' | 'Collected' | 'Failed' | 'Delivered';
  processingStatus: 'Pending' | 'In Inspection' | 'Processing' | 'Completed';
  completionDate?: string;
  disputeStatus: 'None' | 'Open Dispute' | 'Resolved';
  disputeNote?: string;
}

export interface AdminManagedPickup {
  id: string;
  orderId: string;
  productName: string;
  pickupAddress: string;
  assignedCollector: string;
  scheduledDate: string;
  timeSlot: string;
  status: 'Scheduled' | 'Rescheduled' | 'Collected' | 'Failed' | 'Cancelled';
  evidenceSummary: string;
}

export type AdminProcessingStage =
  | 'Reusable'
  | 'Under refurbishment'
  | 'Refurbished'
  | 'Awaiting recycling'
  | 'Sent for recycling'
  | 'Recycling confirmed';

export interface AdminProcessingRecord {
  id: string;
  orderId: string;
  productName: string;
  recyclerName: string;
  weightKg: number;
  classification: AdminProcessingStage;
  evidenceFiles: string[];
  auditNotes: string;
  updatedAt: string;
}

export interface AdminManagedCertificate {
  id: string;
  orderId: string;
  productName: string;
  recyclerName: string;
  issuedDate: string;
  status: 'Active' | 'Revoked';
  orderVerified: boolean;
  revocationReason?: string;
}

export interface AdminRewardRule {
  id: string;
  name: string;
  category: string;
  pointsAwarded: number;
  active: boolean;
}

export interface AdminBadgeItem {
  id: string;
  name: string;
  thresholdPoints: number;
  description: string;
}

export interface AdminRewardTx {
  id: string;
  userName: string;
  action: string;
  points: number;
  date: string;
  flaggedAbuse: boolean;
}

export interface AdminManagedComplaint {
  id: string;
  userName: string;
  relatedOrder: string;
  category: string;
  description: string;
  priority: 'Low' | 'Medium' | 'High';
  status: 'Open' | 'Assigned' | 'Escalated' | 'Resolved';
  assignedTo: string;
  adminResponse?: string;
  createdAt: string;
}

export interface AdminPlatformSettings {
  siteName: string;
  supportEmail: string;
  activeCategories: string[];
  defaultCommissionPct: number;
  basePointsPerKg: number;
  notifyOnHighPriorityComplaint: boolean;
  notifyOnNewVerification: boolean;
  requireTwoAdminApprovalsForPriceEdit: boolean;
}

export interface AdminAuditLog {
  id: string;
  actionPerformed: string;
  adminIdentity: string;
  timestamp: string;
  relatedRecord: string;
  previousStatus?: string;
  updatedStatus?: string;
}

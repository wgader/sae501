export type AssociationStatus = 'PENDING_VALIDATION' | 'VALIDATED' | 'REFUSED' | 'SUSPENDED';
export type AssociationModule = 'evenements' | 'subventions' | 'materiel' | 'salles';
export type RoomTypologie = string;

export type AssociationContact = {
  nom: string;
  prenom: string;
  nomComplet?: string;
  email: string;
  telephone: string | null;
};

export type Association = {
  id: number;
  nom: string;
  numeroRna?: string;
  statut: AssociationStatus;
  permissions: AssociationModule[];
  moduleSubventionActif?: boolean;
  moduleSalleActif?: boolean;
  moduleMaterielActif?: boolean;
  createdAt: string | null;
  contact?: AssociationContact | null;
  nombreMembres?: number | null;
  categorie?: string | null;
  /** Photo de profil déposée par l'association, chemin public /uploads/associations/…. */
  logoUrl?: string | null;
  documents?: AssociationDocument[];
};

export type AssociationDocument = {
  id: number;
  typeDocument: string;
  fichierUrl: string;
  isVerified: boolean;
  size: number;
  originalName: string;
  mimeType: string;
  createdAt: string | null;
};

export type AssociationCounts = {
  pending: number;
  validated: number;
  refused: number;
  total: number;
};

export type AssociationPage = {
  items: Association[];
  page: number;
  itemsPerPage: number;
  totalItems: number;
  counts?: AssociationCounts;
};

export type Salle = {
  id: number;
  nom: string;
  description: string | null;
  imageUrl: string | null;
  adresse: string;
  capaciteMax: number;
  accesPmr: boolean;
  typologie?: RoomTypologie;
  typologieLabel?: string | null;
  equipementsInclus: string[];
  latitude?: number | null;
  longitude?: number | null;
  createdAt: string | null;
  updatedAt: string | null;
  isActive: boolean;
  deletedAt: string | null;
};

export type RoomMapFilters = {
  capacity_min?: number;
  pmr?: boolean;
  typologie?: RoomTypologie;
  amenities?: string[];
  bbox?: [number, number, number, number];
};

export type Equipment = {
  id: number;
  designation: string;
  categorie: string;
  referenceInterne: string | null;
  description: string | null;
  consignesUtilisation: string | null;
  stockTotal: number;
  /** Nombre de jours d'affilée autorisés par la mairie. */
  maxConsecutiveDays: number;
  isArchived: boolean;
  statut: 'Disponible' | 'Archivé';
  imagePath: string | null;
  createdAt: string | null;
};

/** Stock engagé et limites d'un équipement, pour construire son calendrier. */
export type EquipmentOccupancy = {
  stockTotal: number;
  maxConsecutiveDays: number;
  lastDay: string;
  /** Horaires du service de prêt (HH:mm), réglés par la mairie. */
  deskOpening: string;
  deskClosing: string;
  pickupLocation: string | null;
  maxQuantityPerRequest: number | null;
  reservations: { start: string; end: string; quantite: number }[];
};

export type EquipmentAvailability = Equipment & {
  stockEngage: number;
  stockDisponible: number;
};

export type EquipmentAvailabilityResponse = {
  start: string;
  end: string;
  items: EquipmentAvailability[];
};

export type EquipmentReservationLineInput = {
  materielId: number;
  quantite: number;
};

export type BookingPeriod = 'morning' | 'afternoon' | 'evening' | 'full_day';

export type EquipmentReservationInput = {
  motifEvenement: string;
  dateRetrait: string;
  dateRestitution: string;
  periode: BookingPeriod | null;
  lignes: EquipmentReservationLineInput[];
};

export type EquipmentReservation = {
  id: number | null;
  statut: 'En attente' | 'En cours de traitement' | 'Complément requis' | 'Validée' | 'Refusée' | 'Clôturée';
  motifEvenement: string | null;
  dateRetrait: string | null;
  dateRestitution: string | null;
  periode: BookingPeriod | null;
  lignes: Array<{
    materielId: number | null;
    designation: string | null;
    /** Photo de l’équipement (fournie par les routes de l’administration). */
    imagePath?: string | null;
    quantite: number | null;
  }>;
};

export type AdminEquipmentReservation = EquipmentReservation & {
  createdAt: string | null;
  updatedAt: string | null;
  noteInterne: string | null;
  observations: string | null;
  association: {
    id: number | null;
    nom: string | null;
    contact: {
      nom: string | null;
      prenom: string | null;
      email: string | null;
      telephone: string | null;
    };
  };
  documents: AssociationDocument[];
};

export type AdminEquipmentReservationPage = {
  items: AdminEquipmentReservation[];
  page: number;
  itemsPerPage: number;
  totalItems: number;
  counts: {
    pending: number;
    validated: number;
    refused: number;
    total: number;
  };
};

export type StockCheckResult = {
  equipmentId: number;
  currentStock: number;
  requestedStock: number;
  hasConflict: boolean;
  maxBooked: number;
  conflictingReservations: Array<{
    id: number;
    association: string;
    motif: string;
    dateRetrait: string;
    dateRestitution: string;
    quantite: number;
  }>;
};

export type StockAdjustment = {
  id: number;
  previousStock: number;
  newStock: number;
  reason: string;
  createdAt: string;
  agent: {
    id: number | null;
    nom: string | null;
    prenom: string | null;
  };
};

export type AccountProfile = {
  id: number | null;
  email: string | null;
  telephone: string | null;
  nom: string | null;
  prenom: string | null;
  nomAssociation?: string | null;
  nombreMembres?: number | null;
  categorie?: string | null;
  /** Photo de profil de l'association (chemin public), ou null. */
  logoUrl?: string | null;
  typeCompte?: string | null;
  moduleSubventionActif?: boolean | null;
  moduleMaterielActif?: boolean | null;
  moduleSalleActif?: boolean | null;
  moduleEvenementActif?: boolean | null;
};

export type AssociationBankDetails = {
  bic: string | null;
  iban: string | null;
};

export type MunicipalAgent = {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  roles: string[];
};

export type RequestType = 'subvention' | 'materiel' | 'salle' | 'evenement';
export type RequestStatusCategory = 'active' | 'closed';

export type AssociationRequestSummary = {
  id: string;
  rawId: number;
  type: RequestType;
  typeLabel: string;
  intitule: string;
  periode?: BookingPeriod | null;
  statut?: string | null;
  statusCategory: RequestStatusCategory;
  createdAt: string;
  year: number;
  keyDates: {
    depot: string;
    decision?: string;
    exercice?: string;
    retrait?: string;
    restitution?: string;
    debut?: string;
    fin?: string;
  };
  decisionMotif?: string | null;
  observations?: string | null;
  summary: string;
};

export type RequestTimelineEvent = {
  id?: number;
  statut: string;
  label: string;
  commentaire?: string | null;
  auteur?: string | null;
  date: string;
};

export type RequestDocument = {
  id: number;
  typeDocument: string;
  fichierUrl: string;
  description?: string | null;
  createdAt?: string | null;
};

export type AssociationRequestDetail = AssociationRequestSummary & {
  typeSubvention?: string;
  description?: string | null;
  montantDemande?: number;
  montantAccorde?: number | null;
  anneeExercice?: number;
  lignes?: Array<{
    materielId?: number;
    designation: string;
    categorie?: string;
    quantite: number;
    imagePath?: string | null;
  }>;
  cautionMontant?: number | null;
  cautionPayeeAt?: string | null;
  materielRetireAt?: string | null;
  materielRestitueAt?: string | null;
  cautionRendueAt?: string | null;
  salleId?: number;
  salleNom?: string;
  salleAdresse?: string;
  salleCapaciteMax?: number;
  salleAccesPmr?: boolean;
  salleEquipements?: string[];
  capaciteAttendue?: number | null;
  location?: string;
  eventType?: string;
  files?: EventAnnexFile[];
  missingFiles?: string[];
  documentsRequestMessage?: string | null;
  documentsRequestedAt?: string | null;
  documents: RequestDocument[];
  timeline: RequestTimelineEvent[];
};

export type GrantBudgetLine = {
  type: 'depense' | 'recette';
  categorie: string;
  intitule: string;
  montant: string;
};

export type GrantDraft = {
  id: number;
  statut: 'Brouillon';
  typeSubvention: 'Fonctionnement' | 'Projet';
  intituleProjet: string;
  description: string | null;
  publicCible: string | null;
  dateDebutProjet: string | null;
  dateFinProjet: string | null;
  montantDemande: string;
  bic: string | null;
  iban: string | null;
  anneeExercice: number;
  budgetValide: boolean;
  lignesBudget: GrantBudgetLine[];
};

export type GrantDraftInput = Omit<
  GrantDraft,
  'id' | 'statut' | 'anneeExercice' | 'budgetValide'
>;

export type GrantDocument = {
  id: number;
  typeDocument: string;
  fichierUrl: string;
  originalName: string;
  size: number;
  mimeType: string;
  createdAt: string | null;
};

/** Statuts d'un dossier transmis ; « En cours de traitement » vient des anciennes données. */
export type GrantStatus = 'En attente' | 'En cours de traitement' | 'Complément requis' | 'Validée' | 'Refusée' | 'Clôturée';

export type SubmittedGrant = {
  id: number;
  statut: GrantStatus;
  typeSubvention: 'Fonctionnement' | 'Projet';
  intituleProjet: string;
  montantDemande: string;
  montantAccorde: string | null;
  observations: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AdminGrantFilter = 'pending' | 'validated' | 'refused';

export type AdminGrantSummary = {
  id: number;
  statut: GrantStatus;
  typeSubvention: 'Fonctionnement' | 'Projet';
  intituleProjet: string;
  anneeExercice: number;
  montantDemande: string;
  montantAccorde: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  association: { id: number | null; nom: string | null };
};

export type AdminGrantList = {
  items: AdminGrantSummary[];
  counts: Record<'all' | AdminGrantFilter, number>;
};

export type AdminGrantDetail = AdminGrantSummary & {
  description: string | null;
  publicCible: string | null;
  dateDebutProjet: string | null;
  dateFinProjet: string | null;
  bic: string | null;
  iban: string | null;
  observations: string | null;
  contact: { nom: string | null; prenom: string | null; email: string | null; telephone: string | null } | null;
  lignesBudget: GrantBudgetLine[];
  documents: GrantDocument[];
};

export type AdminGrantDecision = {
  status: 'Validée' | 'Refusée';
  montantAccorde?: string;
  message?: string;
};

export type EventAnnexFile = {
  id: number;
  originalName: string;
  fileType: string;
  mimeType: string;
  fileSize: number;
  createdAt: string | null;
  original_name?: string;
  file_type?: string;
  mime_type?: string;
  file_size?: number;
};

export type EventAnnexes = {
  event: AssociationRequestDetail;
  files: EventAnnexFile[];
  missingFiles: string[];
  documentsRequestMessage: string | null;
  documentsRequestedAt: string | null;
};

export type AssociationNotification = {
  id: number;
  title: string;
  message: string;
  type: string;
  event_id?: number | null;
  read_at: string | null;
  created_at: string;
};

export type AssociationNotificationsResponse = {
  items: AssociationNotification[];
  unreadCount: number;
};

export type AdminAgent = {
  id: number;
  email: string;
  nom: string;
  prenom: string;
  telephone: string | null;
  roles: string[];
  isVerified: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string | null;
  /** Présent à la création : l'e-mail d'activation est-il parti ? */
  invitationSent?: boolean;
};

export type AdminAgentPayload = {
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  roles: string[];
};

export type AdminAgentsResponse = {
  items: AdminAgent[];
  page: number;
  itemsPerPage: number;
  totalItems: number;
};

export type RoomOpeningHours = {
  debut: string;
  fin: string;
};

export type PublicRoom = Salle & {
  horairesOuverture: RoomOpeningHours;
};

/** Règles des réservations ponctuelles, fournies par l'API. */
export type RoomBookingRules = {
  /** Dernier jour réservable (AAAA-MM-JJ). */
  lastDay: string;
  maxDays: number;
  stepMinutes: number;
  minMinutes: number;
  openingTime: string;
  closingTime: string;
  /** Périodes réservées à une campagne à venir. */
  blockedPeriods: { start: string; end: string; label: string }[];
};

export type OccupiedSlot = {
  id: number;
  start: string;
  end: string;
  periode?: BookingPeriod | null;
  statut: string;
  isPreReserved: boolean;
  /** Campagne de la demande ; null pour une réservation ponctuelle. */
  campaignId: number | null;
};

export type RoomAvailabilityResponse = {
  room: PublicRoom;
  start: string;
  end: string;
  occupiedSlots: OccupiedSlot[];
};

export type CreateRoomReservationInput = {
  salleId: number;
  motifEvenement: string;
  dateDebut: string;
  dateFin: string;
  periode?: BookingPeriod | null;
  capaciteAttendue?: number | null;
  justificatif?: File | null;
  /** Demande de campagne (arbitrée par la mairie) plutôt que réservation ponctuelle. */
  forCampaign?: boolean;
};

export type RoomReservationResponse = {
  id: number;
  statut: string;
  motifEvenement: string;
  dateDebut: string;
  dateFin: string;
  periode: BookingPeriod | null;
  capaciteAttendue: number | null;
  createdAt: string;
  salle: PublicRoom | null;
  message: string;
};

export type AssociationRequestsResponse = {
  items: AssociationRequestSummary[];
  totalItems: number;
  page: number;
  limit: number;
  totalPages: number;
  counts: {
    all: number;
    active: number;
    closed: number;
    subvention: number;
    materiel: number;
    salle: number;
    evenement: number;
  };
};

export type CampaignStatus = 'PROGRAMMED' | 'ACTIVE' | 'CLOSED';

export type Campaign = {
  id: number;
  seasonLabel: string;
  openingAt: string;
  closingAt: string;
  /** Premier et dernier jour réservables (AAAA-MM-JJ, parfois suivis d'une heure), ou null. */
  periodStart?: string | null;
  periodEnd?: string | null;
  resourceTypes: string[];
  status: CampaignStatus;
  statusLabel?: string;
  createdAt: string;
  updatedAt: string;
};

export type CampaignRequestStatus = 'pending' | 'accepted' | 'refused' | 'closed';

/** Demande de salle d'une campagne, telle que renvoyée par /api/admin/campaigns/{id}/requests. */
export type CampaignRequest = {
  id: number;
  status: CampaignRequestStatus;
  statusLabel: string;
  /** Campagne de rattachement ; null pour une réservation ponctuelle. */
  campaignId: number | null;
  association: { id: number | null; nom: string | null };
  salle: { id: number | null; nom: string | null; capaciteMax: number | null };
  motifEvenement: string | null;
  capaciteAttendue: number | null;
  /** Heure locale sans décalage, par exemple 2027-06-01T18:00:00. */
  dateDebut: string | null;
  dateFin: string | null;
  periode: BookingPeriod | null;
  decisionComment: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  /** Identifiants des demandes de la campagne qui se chevauchent sur la même salle. */
  conflictsWith: number[];
};

export type CampaignRequestsResponse = {
  campaign: Campaign;
  requests: CampaignRequest[];
};

export type CampaignWithTotals = Campaign & {
  /** Demandes reçues (hors annulées), créneaux acceptés et salles attribuées. */
  totals: { requests: number; accepted: number; rooms: number };
};

export type MyCampaignRequestsResponse = {
  campaign: Campaign | null;
  requests: CampaignRequest[];
};

export type RoomRequestsResponse = {
  requests: CampaignRequest[];
};

export type CampaignCurrentResponse = {
  active: boolean;
  campaign: Campaign | null;
};

/** Vœu récurrent d'une association pour la campagne annuelle des salles. */
export type CampaignWishStatus = 'En attente d’arbitrage par la mairie' | 'Attribué' | 'Refusé';
export type CampaignWishFrequency = 'daily' | 'weekly' | 'biweekly' | 'monthly';
export type CampaignWishAudience = 'youth' | 'adults' | 'seniors' | 'all' | 'disability';

export type CampaignWish = {
  id: number;
  type: 'RECURRENT';
  status: CampaignWishStatus;
  salle: { id: number; nom: string };
  startDate?: string;
  dayOfWeek: number;
  dayLabel: string;
  periode: BookingPeriod;
  periodeLabel: string;
  frequency: CampaignWishFrequency;
  frequencyLabel: string;
  activity: string;
  audience: string;
  audienceLabel: string;
  expectedAttendance: number | null;
  decisionComment: string | null;
};

export type CampaignWishSubmission = {
  id: number;
  submittedAt: string;
  wishes: CampaignWish[];
};

export type MyCampaignWishesResponse = {
  campaign: Campaign | null;
  submissions: CampaignWishSubmission[];
};

export type CampaignWishInput = {
  salleId: number;
  startDate: string;
  dayOfWeek: number;
  periode: BookingPeriod;
  frequency: CampaignWishFrequency;
  activity: string;
  audience: CampaignWishAudience;
  expectedAttendance: number | null;
};

export type CampaignWishError = { line: number | null; field: string | null; message: string };

/** Vœux d'une campagne côté mairie, regroupés par salle, jour et période qui se chevauche. */
export type AdminCampaignWish = CampaignWish & {
  association: { id: number; nom: string };
  submittedAt: string;
};

export type AdminCampaignWishGroup = {
  key: string;
  salle: { id: number; nom: string; capaciteMax: number | null };
  dayOfWeek: number;
  dayLabel: string;
  periodeLabel: string;
  disputed: boolean;
  wishes: AdminCampaignWish[];
};

export type AdminCampaignWishes = {
  groups: AdminCampaignWishGroup[];
  counts: { total: number; pending: number; accepted: number; refused: number; disputed: number };
};

/** Modification des réglages : date et agent, pour savoir qui a changé quoi. */
export type SettingsAudit = {
  updatedAt: string | null;
  updatedBy: string | null;
};

export type RoomSettings = SettingsAudit & {
  openingHour: number;
  closingHour: number;
  oneOffMaxDays: number;
  limits: { oneOffMaxDays: number };
};

export type RoomSettingsInput = Pick<RoomSettings, 'openingHour' | 'closingHour' | 'oneOffMaxDays'>;

export type EquipmentSettings = SettingsAudit & {
  /** Heures du service de prêt (HH:mm) : retrait et restitution se font dans ce créneau. */
  deskOpening: string;
  deskClosing: string;
  pickupLocation: string | null;
  /** null : seul le stock limite la quantité demandée. */
  maxQuantityPerRequest: number | null;
  defaultMaxDays: number;
  limits: { maxQuantityPerRequest: number; defaultMaxDays: number; pickupLocation: number };
};

export type EquipmentSettingsInput = Pick<
  EquipmentSettings,
  'deskOpening' | 'deskClosing' | 'pickupLocation' | 'maxQuantityPerRequest' | 'defaultMaxDays'
>;

export type EquipmentCategory = {
  code: string;
  label: string;
};

export type RoomCategory = {
  code: string;
  label: string;
};

export type AdminRoomCategory = RoomCategory & {
  id: number;
  roomCount: number;
};

export type AdminEquipmentCategory = EquipmentCategory & {
  id: number;
  equipmentCount: number;
};

/** Accueil de l'administration : ce qui attend une décision, l'agenda et la campagne. */
export type AdminDashboardPending = {
  registrations: number;
  grants: number;
  rooms: number;
  equipment: number;
  events: number;
};

export type AdminDashboardAgendaItem = {
  type: 'room' | 'equipment' | 'event';
  id: number;
  title: string;
  place: string | null;
  association: string | null;
  startsAt: string;
  periode?: BookingPeriod | null;
};

export type AdminDashboard = {
  pending: AdminDashboardPending;
  totals: { associations: number; rooms: number; equipment: number };
  latestRegistrations: { id: number; nom: string; createdAt: string | null; contact: string | null }[];
  agenda: AdminDashboardAgendaItem[];
  campaign: {
    id: number;
    seasonLabel: string | null;
    status: 'PROGRAMMED' | 'ACTIVE';
    openingAt: string | null;
    closingAt: string | null;
    pendingWishes: number;
  } | null;
};

export type FaqItem = {
  id: number;
  question: string;
  answer: string;
  displayOrder: number;
};

export type LegalSection = {
  title: string;
  text: string;
};

export type LegalContent = {
  id: number;
  type: 'cgu' | 'mentions_legales';
  title: string;
  subtitle: string | null;
  lastUpdated: string | null;
  sections: LegalSection[];
  updatedAt?: string | null;
  updatedBy?: string | null;
};

export type GrantDocumentType = {
  id: number;
  label: string;
  isRequired: boolean;
  displayOrder: number;
};

export type GrantResource = {
  id: number;
  label: string;
  url: string;
  isExternal: boolean;
  displayOrder: number;
};


/* ── Historique des attributions (GET /api/schedules/history) ──────────────── */

export type ScheduleRoomAttribution = {
  type: 'salle';
  id: number;
  statut: string | null;
  motifEvenement: string | null;
  campagne: string | null;
  start: string;
  end: string;
  hours: number;
  periode: BookingPeriod | null;
  salle: { id: number; nom: string | null };
};

export type ScheduleEquipmentAttribution = {
  type: 'materiel';
  id: number;
  statut: string | null;
  motifEvenement: string | null;
  start: string;
  end: string;
  periode: BookingPeriod | null;
  lignes: { materielId: number; designation: string | null; quantite: number }[];
};

export type ScheduleAttribution = ScheduleRoomAttribution | ScheduleEquipmentAttribution;

export type ScheduleHistoryYear = {
  year: number;
  roomReservationCount: number;
  roomHoursGranted: number;
  equipmentReservationCount: number;
  equipmentQuantity: number;
  rooms: { id: number; nom: string | null; reservationCount: number; hours: number }[];
  equipment: { id: number; designation: string | null; reservationCount: number; quantity: number }[];
  attributions: ScheduleAttribution[];
};

export type ScheduleHistory = {
  association: { id: number; nom: string | null };
  totals: {
    roomReservationCount: number;
    roomHoursGranted: number;
    equipmentReservationCount: number;
    equipmentQuantity: number;
  };
  years: ScheduleHistoryYear[];
};

/** Assistant Féo : bouton de redirection, toujours vers une page interne choisie par l'API. */
export type ChatbotAction = {
  id: string;
  label: string;
  path: string;
};

export type ChatbotContact = {
  email: string;
  phone: string | null;
  hours: string | null;
};

export type ChatbotReply = {
  answer: string;
  actions: ChatbotAction[];
  resolved: boolean;
  /** Vrai quand l'IA est indisponible et que Féo répond par mots-clés. */
  degraded: boolean;
  contact: ChatbotContact | null;
};

export type ChatbotHistoryItem = {
  role: 'user' | 'assistant';
  content: string;
};

export type ChatbotSupportSettings = ChatbotContact & {
  limits: { hours: number };
  updatedAt: string | null;
  updatedBy: string | null;
};

export type ChatbotUnresolvedQuestion = {
  id: number;
  question: string;
  createdAt: string;
};

export type ChatbotUnresolvedList = {
  total: number;
  retentionDays: number;
  items: ChatbotUnresolvedQuestion[];
};

-- Rider Trip, theo BA bản 3.4. PostgreSQL 16 + PostGIS. 110 bảng, 8 khung xem, 1 phép tìm xế rảnh
CREATE EXTENSION IF NOT EXISTS postgis;
-- Rider Trip: sinh từ bản thiết kế dữ liệu
CREATE FUNCTION forbid_change() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RAISE EXCEPTION 'append only'; END$$;
CREATE FUNCTION check_advance_cap() RETURNS trigger LANGUAGE plpgsql AS $$DECLARE s bigint;BEGIN
 PERFORM pg_advisory_xact_lock(7001);
 SELECT coalesce(sum(amount),0) INTO s FROM advance WHERE status<>'refused' AND id<>NEW.id AND created_at>NEW.created_at-interval '3 months';
 IF NEW.status<>'refused' AND s+NEW.amount>10000000 THEN RAISE EXCEPTION 'advance cap'; END IF; RETURN NEW; END$$;
CREATE TABLE account (
  id uuid PRIMARY KEY,
  display_name varchar(80) NOT NULL,
  email varchar(254) UNIQUE,
  phone varchar(16) UNIQUE,
  language varchar(10) NOT NULL,
  status text NOT NULL CHECK (status IN ('active','disabled','soft_deleted','deleted')),
  email_verified_at timestamptz,
  phone_verified_at timestamptz,
  failed_logins smallint NOT NULL,
  locked_until timestamptz,
  disabled_at timestamptz,
  disabled_by uuid,
  disabled_reason varchar(500),
  delete_requested_at timestamptz,
  purge_after date,
  created_at timestamptz NOT NULL,
  CHECK (status='deleted' OR email IS NOT NULL OR phone IS NOT NULL),
  CHECK (status<>'disabled' OR (disabled_at IS NOT NULL AND disabled_by IS NOT NULL AND disabled_reason IS NOT NULL)),
  CHECK (status<>'soft_deleted' OR delete_requested_at IS NOT NULL)
);
CREATE TABLE login_identity (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL,
  provider text NOT NULL CHECK (provider IN ('email','phone','google','apple')),
  subject varchar(255),
  secret_hash varchar(255),
  created_at timestamptz NOT NULL,
  UNIQUE (provider,subject),
  UNIQUE (account_id,provider),
  CHECK ((provider IN ('google','apple'))=(subject IS NOT NULL))
);
CREATE TABLE device (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL,
  platform text NOT NULL CHECK (platform IN ('web','ios','android')),
  push_token text,
  session_hash varchar(64) UNIQUE,
  last_seen_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE TABLE verification_code (
  id uuid PRIMARY KEY,
  account_id uuid,
  target varchar(254) NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('login','verify_phone','verify_email','staff_second_step','assist')),
  code_hash varchar(64) NOT NULL,
  attempts smallint NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);
CREATE TABLE role (
  code varchar(30) PRIMARY KEY,
  name varchar(60) NOT NULL,
  scope text NOT NULL CHECK (scope IN ('own','province','system'))
);
CREATE TABLE data_resource (
  code varchar(60) PRIMARY KEY,
  name varchar(100) NOT NULL,
  sensitivity text NOT NULL CHECK (sensitivity IN ('public','private','sensitive','internal')),
  UNIQUE (name)
);
CREATE TABLE permission (
  code varchar(60) PRIMARY KEY,
  resource varchar(60) NOT NULL,
  action text NOT NULL CHECK (action IN ('view','create','update','approve','hide','export')),
  needs_reason boolean NOT NULL,
  UNIQUE (resource,action)
);
CREATE TABLE role_permission (
  role_code varchar(30) NOT NULL,
  permission_code varchar(60) NOT NULL,
  condition text NOT NULL CHECK (condition IN ('own','related_trip','province','open_case','all')),
  PRIMARY KEY (role_code,permission_code)
);
CREATE TABLE account_role (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL,
  role_code varchar(30) NOT NULL,
  province_id uuid,
  granted_by uuid,
  granted_at timestamptz NOT NULL,
  revoked_at timestamptz,
  CHECK (role_code<>'office' OR province_id IS NOT NULL)
);
CREATE TABLE staff (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL UNIQUE,
  full_name varchar(100) NOT NULL,
  work_phone varchar(16) NOT NULL,
  second_step_secret text,
  status text NOT NULL CHECK (status IN ('working','ended')),
  ended_at date
);
CREATE TABLE staff_conflict (
  staff_id uuid NOT NULL,
  partner_id uuid NOT NULL,
  relation varchar(50) NOT NULL,
  declared_at timestamptz NOT NULL,
  PRIMARY KEY (staff_id,partner_id)
);
CREATE TABLE duty_shift (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  staff_id uuid NOT NULL,
  duty text NOT NULL CHECK (duty IN ('primary','backup')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  CHECK (ends_at>starts_at)
);
CREATE TABLE assist_grant (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL,
  staff_id uuid NOT NULL,
  code_id uuid NOT NULL UNIQUE,
  scope text NOT NULL CHECK (scope IN ('profile','price','calendar','menu')),
  granted_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE TABLE access_log (
  id bigint PRIMARY KEY,
  account_id uuid NOT NULL,
  resource varchar(60) NOT NULL,
  record_id uuid NOT NULL,
  reason text NOT NULL CHECK (reason IN ('review_partner','contact_partner','document_expiry','deposit_check','complaint','incident','data_request','periodic_check')),
  case_id uuid,
  at timestamptz NOT NULL
);
CREATE TABLE audit_log (
  id bigint PRIMARY KEY,
  account_id uuid,
  action varchar(60) NOT NULL,
  entity varchar(60) NOT NULL,
  entity_id uuid,
  "before" jsonb,
  "after" jsonb,
  reason varchar(500),
  at timestamptz NOT NULL
);
CREATE TABLE status_history (
  id bigint PRIMARY KEY,
  entity varchar(60) NOT NULL,
  entity_id uuid NOT NULL,
  from_status varchar(30),
  to_status varchar(30) NOT NULL,
  changed_by uuid,
  reason varchar(500),
  at timestamptz NOT NULL
);
CREATE TABLE customer (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL UNIQUE,
  full_name varchar(100),
  nationality char(2),
  contact_channel text CHECK (contact_channel IN ('phone','whatsapp','zalo','email','other')),
  contact_value varchar(100),
  insurance_provider varchar(100),
  insurance_number text,
  transfer_only_until date,
  adult_confirmed_at timestamptz,
  created_at timestamptz NOT NULL
);
CREATE TABLE emergency_contact (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL,
  name varchar(100) NOT NULL,
  phone varchar(16) NOT NULL,
  relation varchar(50),
  language varchar(10)
);
CREATE TABLE policy_version (
  id uuid PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('terms','privacy','cancellation','partner_commitment')),
  version varchar(20) NOT NULL,
  language varchar(10) NOT NULL,
  content text NOT NULL,
  effective_at timestamptz NOT NULL,
  UNIQUE (kind,version,language)
);
CREATE TABLE consent (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('terms','location','documents','deposit_proof','ai_processing','marketing')),
  policy_id uuid NOT NULL,
  granted_at timestamptz NOT NULL,
  withdrawn_at timestamptz
);
CREATE TABLE data_request (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('view','export','correct','delete','withdraw')),
  status text NOT NULL CHECK (status IN ('new','acknowledged','working','on_hold','done','refused')),
  detail varchar(1000),
  received_at timestamptz NOT NULL,
  ack_due_at timestamptz NOT NULL,
  due_at timestamptz NOT NULL,
  hold_reason varchar(500),
  handled_by uuid,
  done_at timestamptz
);
CREATE TABLE data_breach (
  id uuid PRIMARY KEY,
  found_at timestamptz NOT NULL,
  description varchar(2000) NOT NULL,
  affected_count integer,
  includes_location boolean NOT NULL,
  report_due_at timestamptz NOT NULL,
  authority_notified_at timestamptz,
  people_notified_at timestamptz,
  resolution varchar(2000)
);
CREATE TABLE province_signup (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  email varchar(254) NOT NULL,
  created_at timestamptz NOT NULL,
  unsubscribed_at timestamptz,
  UNIQUE (province_id,email)
);
CREATE TABLE availability_alert (
  id uuid PRIMARY KEY,
  customer_id uuid NOT NULL,
  rider_id uuid,
  vehicle_id uuid,
  room_type_id uuid,
  start_date date NOT NULL,
  days smallint NOT NULL,
  created_at timestamptz NOT NULL,
  notified_at timestamptz,
  CHECK (num_nonnulls(rider_id,vehicle_id,room_type_id)=1),
  CHECK (days>=1)
);
CREATE TABLE partner (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('rider','car_company','lodging','eatery')),
  display_name varchar(100) NOT NULL,
  legal_name varchar(150) NOT NULL,
  contact_phone varchar(16) NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','checking','need_more','meeting','rejected','active','hidden','ended')),
  payment_mode text NOT NULL CHECK (payment_mode IN ('transfer_deposit','cash_on_meeting','no_deposit')),
  instant_accept boolean NOT NULL,
  instant_off_until date,
  calendar_checked_at timestamptz,
  hidden_reason varchar(500),
  reopen_at date,
  commitment_id uuid,
  committed_at timestamptz,
  created_at timestamptz NOT NULL,
  CHECK (status<>'hidden' OR hidden_reason IS NOT NULL),
  CHECK (status<>'active' OR committed_at IS NOT NULL)
);
CREATE TABLE partner_language (
  partner_id uuid NOT NULL,
  language varchar(10) NOT NULL,
  PRIMARY KEY (partner_id,language)
);
CREATE TABLE partner_member (
  partner_id uuid NOT NULL,
  account_id uuid NOT NULL,
  member_role text NOT NULL CHECK (member_role IN ('owner','helper')),
  added_at timestamptz NOT NULL,
  PRIMARY KEY (partner_id,account_id)
);
CREATE TABLE partner_person (
  account_id uuid PRIMARY KEY NOT NULL,
  full_name varchar(100) NOT NULL,
  gender text CHECK (gender IN ('male','female','other')),
  birth_date date NOT NULL,
  home_address_encrypted text NOT NULL,
  updated_at timestamptz NOT NULL
);
CREATE TABLE partner_document (
  id uuid PRIMARY KEY,
  partner_id uuid,
  driver_id uuid,
  vehicle_id uuid,
  type text NOT NULL CHECK (type IN ('id_card','portrait','licence','vehicle_registration','insurance','commune_registration','business_registration','security_certificate','fire_safety','transport_licence','food_safety','authorization')),
  number_encrypted text,
  number_hash varchar(64),
  media_id uuid NOT NULL,
  expires_at date,
  result text NOT NULL CHECK (result IN ('pending','passed','need_more','failed')),
  reason varchar(500),
  checked_by uuid,
  checked_at timestamptz,
  CHECK (result NOT IN ('need_more','failed') OR reason IS NOT NULL),
  CHECK (num_nonnulls(partner_id,driver_id,vehicle_id)=1)
);
CREATE TABLE partner_visit (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL,
  staff_id uuid NOT NULL,
  scheduled_at timestamptz NOT NULL,
  done_at timestamptz,
  result text NOT NULL CHECK (result IN ('waiting','passed','failed')),
  note varchar(1000)
);
CREATE TABLE visit_check (
  visit_id uuid NOT NULL,
  item text NOT NULL CHECK (item IN ('original_papers','vehicle','test_ride','room','hot_water','wifi','phone')),
  passed boolean NOT NULL,
  note varchar(500),
  PRIMARY KEY (visit_id,item)
);
CREATE TABLE payout_account (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('bank','mobile_money')),
  bank varchar(100) NOT NULL,
  holder_name varchar(100) NOT NULL,
  holder text NOT NULL CHECK (holder IN ('self','business','family')),
  authorization_id uuid,
  number_encrypted text NOT NULL,
  number_last4 char(4) NOT NULL,
  international_qr_id uuid,
  status text NOT NULL CHECK (status IN ('pending','verified','retired')),
  called_back_at timestamptz,
  verified_by uuid,
  CHECK (holder<>'family' OR authorization_id IS NOT NULL)
);
CREATE TABLE rider (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL UNIQUE,
  intro varchar(1000),
  riding_since smallint
);
CREATE TABLE rider_route (
  rider_id uuid NOT NULL,
  route varchar(100) NOT NULL,
  PRIMARY KEY (rider_id,route)
);
CREATE TABLE driver (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL,
  full_name varchar(100) NOT NULL,
  phone varchar(16) NOT NULL,
  status text NOT NULL CHECK (status IN ('active','paused'))
);
CREATE TABLE driver_language (
  driver_id uuid NOT NULL,
  language varchar(10) NOT NULL,
  PRIMARY KEY (driver_id,language)
);
CREATE TABLE vehicle (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL,
  type text NOT NULL CHECK (type IN ('motorbike','car')),
  model varchar(80) NOT NULL,
  plate varchar(15) NOT NULL UNIQUE,
  seats smallint NOT NULL,
  status text NOT NULL CHECK (status IN ('active','paused')),
  CHECK (type<>'motorbike' OR seats=1)
);
CREATE TABLE calendar_day (
  id uuid PRIMARY KEY,
  day date NOT NULL,
  rider_id uuid,
  vehicle_id uuid,
  driver_id uuid,
  kind text NOT NULL CHECK (kind IN ('busy','held','booked','blocked')),
  card_id uuid,
  CHECK (rider_id IS NOT NULL OR vehicle_id IS NOT NULL OR driver_id IS NOT NULL),
  CHECK ((kind IN ('held','booked'))=(card_id IS NOT NULL)),
  UNIQUE (rider_id,day),
  UNIQUE (vehicle_id,day),
  UNIQUE (driver_id,day)
);
CREATE TABLE lodging (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL UNIQUE,
  kind text NOT NULL CHECK (kind IN ('homestay','guesthouse','hotel')),
  address varchar(200) NOT NULL,
  location geography NOT NULL,
  road_note varchar(500),
  checkin_from time NOT NULL,
  checkout_until time NOT NULL,
  late_arrival boolean NOT NULL,
  house_rules varchar(1000),
  night_contact_name varchar(100) NOT NULL,
  night_contact_phone varchar(16) NOT NULL
);
CREATE TABLE lodging_amenity (
  lodging_id uuid NOT NULL,
  amenity text NOT NULL CHECK (amenity IN ('hot_water','wifi','heating','parking')),
  PRIMARY KEY (lodging_id,amenity)
);
CREATE TABLE room_type (
  id uuid PRIMARY KEY,
  lodging_id uuid NOT NULL,
  name varchar(80) NOT NULL,
  max_people smallint NOT NULL,
  bed varchar(80) NOT NULL,
  private_bathroom boolean NOT NULL,
  unit text NOT NULL CHECK (unit IN ('room','bed')),
  total_units smallint NOT NULL,
  is_active boolean NOT NULL
);
CREATE TABLE room_day (
  room_type_id uuid NOT NULL,
  day date NOT NULL,
  open_units smallint NOT NULL,
  held_units smallint NOT NULL,
  updated_at timestamptz NOT NULL,
  PRIMARY KEY (room_type_id,day),
  CHECK (held_units>=0 AND held_units<=open_units)
);
CREATE TABLE eatery (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL UNIQUE,
  location geography NOT NULL,
  allergy_phrase_note varchar(500)
);
CREATE TABLE eatery_hour (
  eatery_id uuid NOT NULL,
  weekday smallint NOT NULL,
  opens_at time NOT NULL,
  closes_at time NOT NULL,
  PRIMARY KEY (eatery_id,weekday,opens_at),
  CHECK (weekday BETWEEN 1 AND 7)
);
CREATE TABLE dish (
  id uuid PRIMARY KEY,
  eatery_id uuid NOT NULL,
  name varchar(80) NOT NULL,
  name_en varchar(80),
  price integer NOT NULL,
  confirmed_at timestamptz NOT NULL,
  is_active boolean NOT NULL
);
CREATE TABLE dish_tag (
  dish_id uuid NOT NULL,
  tag text NOT NULL CHECK (tag IN ('vegetarian','no_pork')),
  PRIMARY KEY (dish_id,tag)
);
CREATE TABLE dish_allergen (
  dish_id uuid NOT NULL,
  allergen text NOT NULL CHECK (allergen IN ('peanut','tree_nut','egg','milk','fish','shellfish','soy','wheat','sesame')),
  PRIMARY KEY (dish_id,allergen)
);
CREATE TABLE price_list (
  id uuid PRIMARY KEY,
  rider_id uuid,
  vehicle_id uuid,
  room_type_id uuid,
  kind text NOT NULL CHECK (kind IN ('normal','peak','waiting_day')),
  amount integer NOT NULL,
  valid_from date NOT NULL,
  valid_to date,
  confirmed_at timestamptz NOT NULL,
  created_by uuid NOT NULL,
  CHECK (num_nonnulls(rider_id,vehicle_id,room_type_id)=1),
  CHECK (amount>0)
);
CREATE TABLE price_include (
  price_id uuid NOT NULL,
  item text NOT NULL CHECK (item IN ('fuel','rider_meals','rider_bed','tax','breakfast')),
  included boolean NOT NULL,
  PRIMARY KEY (price_id,item)
);
CREATE TABLE extra_price (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('return_elsewhere','dinner','laundry','other')),
  name varchar(80) NOT NULL,
  amount integer NOT NULL,
  place_id uuid,
  is_active boolean NOT NULL
);
CREATE TABLE content_review (
  id uuid PRIMARY KEY,
  partner_id uuid NOT NULL,
  target varchar(60) NOT NULL,
  old_value jsonb,
  new_value jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('waiting','approved','returned')),
  reason varchar(500),
  reviewed_by uuid,
  due_at timestamptz NOT NULL
);
CREATE TABLE media (
  id uuid PRIMARY KEY,
  uploaded_by uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('image','video','audio','pdf')),
  storage_key varchar(255) NOT NULL UNIQUE,
  sensitivity text NOT NULL CHECK (sensitivity IN ('public','private','sensitive')),
  checksum varchar(64) NOT NULL,
  taken_at timestamptz,
  delete_after date
);
CREATE TABLE media_link (
  id uuid PRIMARY KEY,
  media_id uuid NOT NULL,
  partner_id uuid,
  vehicle_id uuid,
  room_type_id uuid,
  dish_id uuid,
  place_id uuid,
  review_id uuid,
  complaint_id uuid,
  sort smallint NOT NULL,
  CHECK (num_nonnulls(partner_id,vehicle_id,room_type_id,dish_id,place_id,review_id,complaint_id)=1)
);
CREATE TABLE trip (
  id uuid PRIMARY KEY,
  customer_id uuid NOT NULL,
  name varchar(80) NOT NULL,
  start_date date,
  days smallint NOT NULL,
  people smallint NOT NULL,
  pickup varchar(200),
  dropoff varchar(200),
  transport text CHECK (transport IN ('rider','car','own')),
  pace text CHECK (pace IN ('relaxed','full')),
  preferences varchar(500),
  source text NOT NULL CHECK (source IN ('ai','template','own')),
  status text NOT NULL CHECK (status IN ('planning','booked','running','done','cancelled')),
  created_at timestamptz NOT NULL,
  CHECK (days>=1 AND people>=1)
);
CREATE TABLE trip_member (
  id uuid PRIMARY KEY,
  trip_id uuid NOT NULL,
  account_id uuid,
  name varchar(100) NOT NULL,
  invite_hash varchar(64) UNIQUE,
  joined_at timestamptz
);
CREATE TABLE trip_stop (
  id uuid PRIMARY KEY,
  trip_id uuid NOT NULL,
  day_no smallint NOT NULL,
  seq smallint NOT NULL,
  place_id uuid,
  eatery_id uuid,
  custom_name varchar(100),
  km numeric(6,1),
  ride_minutes smallint,
  stay_minutes smallint,
  depart_time time,
  UNIQUE (trip_id,day_no,seq),
  CHECK (depart_time IS NULL OR seq=1),
  CHECK (stay_minutes BETWEEN 0 AND 720),
  CHECK (num_nonnulls(place_id,eatery_id,custom_name)=1)
);
CREATE TABLE own_stay (
  trip_id uuid NOT NULL,
  night date NOT NULL,
  name varchar(100) NOT NULL,
  address varchar(200),
  PRIMARY KEY (trip_id,night)
);
CREATE TABLE trip_share (
  id uuid PRIMARY KEY,
  trip_id uuid NOT NULL,
  token_hash varchar(64) NOT NULL UNIQUE,
  show_live boolean NOT NULL,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz
);
CREATE TABLE trip_card (
  id uuid PRIMARY KEY,
  code varchar(12) NOT NULL UNIQUE,
  trip_id uuid NOT NULL,
  member_id uuid,
  rider_id uuid,
  vehicle_id uuid,
  driver_id uuid,
  start_date date NOT NULL,
  days smallint NOT NULL,
  pickup_time time,
  pickup varchar(200) NOT NULL,
  dropoff varchar(200) NOT NULL,
  route_snapshot jsonb NOT NULL,
  price_id uuid NOT NULL,
  surcharge integer NOT NULL,
  payment_mode text NOT NULL CHECK (payment_mode IN ('transfer_deposit','cash_on_meeting','no_deposit')),
  policy_id uuid NOT NULL,
  agreed_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('pending','change_proposed','confirmed','running','done','declined','expired','cancelled','no_show_rider','no_show_guest','stopped')),
  status_reason varchar(500),
  reply_due_at timestamptz NOT NULL,
  instant boolean NOT NULL,
  reminded_at timestamptz,
  confirmed_at timestamptz,
  request_key varchar(64) NOT NULL UNIQUE,
  platform_fee integer,
  CHECK (num_nonnulls(rider_id,vehicle_id)=1),
  CHECK (NOT instant OR status<>'pending'),
  CHECK (days>=1 AND surcharge>=0)
);
CREATE TABLE room_hold (
  id uuid PRIMARY KEY,
  code varchar(12) NOT NULL UNIQUE,
  trip_id uuid NOT NULL,
  room_type_id uuid NOT NULL,
  checkin date NOT NULL,
  nights smallint NOT NULL,
  units smallint NOT NULL,
  guests smallint NOT NULL,
  price_id uuid NOT NULL,
  payment_mode text NOT NULL CHECK (payment_mode IN ('transfer_deposit','cash_on_meeting','no_deposit')),
  policy_id uuid NOT NULL,
  agreed_at timestamptz NOT NULL,
  arrival_estimate timestamptz,
  status text NOT NULL CHECK (status IN ('pending','held','staying','checked_out','declined','expired','cancelled','no_room','no_show')),
  status_reason varchar(500),
  reply_due_at timestamptz NOT NULL,
  instant boolean NOT NULL,
  reminded_at timestamptz,
  arrived_at timestamptz,
  checked_out_at timestamptz,
  request_key varchar(64) NOT NULL UNIQUE,
  platform_fee integer,
  CHECK (NOT instant OR status<>'pending'),
  CHECK (nights>=1 AND units>=1 AND guests>=1)
);
CREATE TABLE change_request (
  id uuid PRIMARY KEY,
  card_id uuid,
  hold_id uuid,
  proposed_by uuid NOT NULL,
  "before" jsonb NOT NULL,
  "after" jsonb NOT NULL,
  status text NOT NULL CHECK (status IN ('waiting','accepted','refused','expired')),
  expires_at timestamptz NOT NULL,
  answered_at timestamptz,
  CHECK (num_nonnulls(card_id,hold_id)=1)
);
CREATE TABLE reconfirm (
  id uuid PRIMARY KEY,
  card_id uuid,
  hold_id uuid,
  side text NOT NULL CHECK (side IN ('partner','guest')),
  round text NOT NULL CHECK (round IN ('three_days','evening_before')),
  asked_at timestamptz NOT NULL,
  answer text CHECK (answer IN ('yes','no')),
  answered_at timestamptz,
  called_by uuid,
  CHECK (num_nonnulls(card_id,hold_id)=1)
);
CREATE TABLE trip_event (
  id uuid PRIMARY KEY,
  card_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('safety_check','start','stop_reached','day_end','rest_reminder','wrong_vehicle','stop_request','end')),
  by_account uuid,
  data jsonb,
  happened_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL
);
CREATE TABLE extra_charge (
  id uuid PRIMARY KEY,
  card_id uuid,
  hold_id uuid,
  description varchar(200) NOT NULL,
  amount integer NOT NULL,
  status text NOT NULL CHECK (status IN ('proposed','accepted','refused')),
  answered_at timestamptz,
  CHECK (num_nonnulls(card_id,hold_id)=1)
);
CREATE TABLE deposit (
  id uuid PRIMARY KEY,
  card_id uuid UNIQUE,
  hold_id uuid UNIQUE,
  amount integer NOT NULL,
  method text NOT NULL CHECK (method IN ('transfer','cash')),
  transfer_note varchar(50),
  payout_id uuid,
  partner_amount integer,
  guest_amount integer,
  status text NOT NULL CHECK (status IN ('waiting','proof_sent','checking','received','applied','expired','refund_due','refunded','kept')),
  due_at timestamptz NOT NULL,
  received_at timestamptz,
  refund_amount integer,
  refund_due_at timestamptz,
  refund_confirmed_at timestamptz,
  check_result text CHECK (check_result IN ('received','not_arrived','wrong_account','suspected_fake')),
  checked_by uuid,
  CHECK (num_nonnulls(card_id,hold_id)=1),
  CHECK (amount>0),
  CHECK (method='cash' OR (payout_id IS NOT NULL AND transfer_note IS NOT NULL)),
  CHECK (method='transfer' OR status NOT IN ('received','applied') OR checked_by IS NOT NULL OR (coalesce(partner_amount,0)=amount AND coalesce(guest_amount,0)=amount))
);
CREATE TABLE deposit_proof (
  id uuid PRIMARY KEY,
  deposit_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('deposit','refund')),
  media_id uuid NOT NULL,
  bank_reference text,
  sent_by uuid NOT NULL,
  sent_at timestamptz NOT NULL
);
CREATE TABLE final_payment (
  id uuid PRIMARY KEY,
  card_id uuid UNIQUE,
  hold_id uuid UNIQUE,
  amount_due integer NOT NULL,
  days_run smallint,
  method text CHECK (method IN ('cash','transfer')),
  partner_amount integer,
  partner_at timestamptz,
  guest_amount integer,
  guest_at timestamptz,
  status text NOT NULL CHECK (status IN ('waiting','matched','mismatch','resolved')),
  resolved_by uuid,
  CHECK (num_nonnulls(card_id,hold_id)=1)
);
CREATE TABLE location_point (
  id bigint PRIMARY KEY,
  card_id uuid NOT NULL,
  source text NOT NULL CHECK (source IN ('rider','guest')),
  location geography NOT NULL,
  accuracy_m smallint,
  captured_at timestamptz NOT NULL,
  received_at timestamptz NOT NULL
);
CREATE TABLE conversation (
  id uuid PRIMARY KEY,
  customer_id uuid NOT NULL,
  partner_id uuid NOT NULL,
  trip_id uuid,
  blocked_by uuid,
  created_at timestamptz NOT NULL,
  UNIQUE (customer_id,partner_id,trip_id)
);
CREATE TABLE message (
  id uuid PRIMARY KEY,
  conversation_id uuid NOT NULL,
  sender_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('text','voice','template','system')),
  body varchar(2000),
  language varchar(10),
  media_id uuid,
  has_account_number boolean NOT NULL,
  has_phone_or_link boolean NOT NULL,
  sent_at timestamptz NOT NULL,
  read_at timestamptz
);
CREATE TABLE message_translation (
  message_id uuid NOT NULL,
  language varchar(10) NOT NULL,
  body text NOT NULL,
  number_mismatch boolean NOT NULL,
  PRIMARY KEY (message_id,language)
);
CREATE TABLE ai_usage (
  id uuid PRIMARY KEY,
  account_id uuid,
  purpose text NOT NULL CHECK (purpose IN ('route','translate','question')),
  cost_vnd integer NOT NULL,
  reported_wrong boolean NOT NULL,
  created_at timestamptz NOT NULL
);
CREATE TABLE review (
  id uuid PRIMARY KEY,
  card_id uuid UNIQUE,
  hold_id uuid UNIQUE,
  trip_id uuid,
  eatery_id uuid,
  body varchar(1000),
  language varchar(10),
  reply varchar(1000),
  replied_at timestamptz,
  status text NOT NULL CHECK (status IN ('visible','reported','removed')),
  removed_reason varchar(500),
  created_at timestamptz NOT NULL,
  CHECK (num_nonnulls(card_id,hold_id,eatery_id)=1),
  CHECK (eatery_id IS NULL OR trip_id IS NOT NULL),
  UNIQUE (trip_id,eatery_id),
  CHECK (status<>'removed' OR removed_reason IS NOT NULL)
);
CREATE TABLE review_score (
  review_id uuid NOT NULL,
  criterion text NOT NULL CHECK (criterion IN ('safe_riding','punctual','attitude','vehicle_as_described','clean','as_photo','right_price')),
  score smallint NOT NULL,
  PRIMARY KEY (review_id,criterion),
  CHECK (score BETWEEN 1 AND 5)
);
CREATE TABLE guest_note (
  id uuid PRIMARY KEY,
  card_id uuid,
  hold_id uuid,
  author_id uuid NOT NULL,
  score smallint NOT NULL,
  note varchar(500),
  CHECK (num_nonnulls(card_id,hold_id)=1)
);
CREATE TABLE content_report (
  id uuid PRIMARY KEY,
  reporter_id uuid NOT NULL,
  message_id uuid,
  review_id uuid,
  reason varchar(500) NOT NULL,
  status text NOT NULL CHECK (status IN ('new','kept','removed')),
  handled_by uuid,
  CHECK (num_nonnulls(message_id,review_id)=1)
);
CREATE TABLE complaint (
  id uuid PRIMARY KEY,
  code varchar(12) NOT NULL UNIQUE,
  type text NOT NULL CHECK (type IN ('wrong_price','not_as_photo','broke_appointment','deposit_not_refunded','attitude','safety','other')),
  opened_by uuid NOT NULL,
  card_id uuid,
  hold_id uuid,
  trip_id uuid,
  eatery_id uuid,
  status text NOT NULL CHECK (status IN ('new','hearing','concluded','re_reviewing','closed')),
  due_at timestamptz NOT NULL,
  handler_id uuid,
  conclusion varchar(3000),
  refund_amount integer,
  difference_amount integer,
  concluded_at timestamptz,
  appealed_at timestamptz,
  reviewer_id uuid,
  CHECK (num_nonnulls(card_id,hold_id,trip_id)=1),
  CHECK (reviewer_id IS NULL OR reviewer_id<>handler_id),
  CHECK ((trip_id IS NULL)=(eatery_id IS NULL))
);
CREATE TABLE complaint_statement (
  id uuid PRIMARY KEY,
  complaint_id uuid NOT NULL,
  account_id uuid NOT NULL,
  body varchar(3000),
  contact_attempts smallint NOT NULL,
  at timestamptz NOT NULL
);
CREATE TABLE violation (
  id uuid PRIMARY KEY,
  partner_id uuid,
  complaint_id uuid,
  kind text NOT NULL CHECK (kind IN ('late_cancel','no_show','double_booked','no_room','overcharge','serious')),
  occurrence smallint NOT NULL,
  action text NOT NULL CHECK (action IN ('warn','instant_off_30','hide_14','hide_30','propose_end','ended','removed')),
  override_reason varchar(500),
  decided_by uuid NOT NULL,
  approved_by uuid,
  decided_at timestamptz NOT NULL,
  CHECK (action<>'ended' OR approved_by IS NOT NULL),
  CHECK (num_nonnulls(partner_id,complaint_id)=1)
);
CREATE TABLE absence_report (
  id uuid PRIMARY KEY,
  card_id uuid,
  hold_id uuid,
  kind text NOT NULL CHECK (kind IN ('sick','vehicle','outage')),
  first_media_id uuid,
  called_at timestamptz,
  proof_media_id uuid,
  proof_due_at timestamptz NOT NULL,
  locked_until date,
  status text NOT NULL CHECK (status IN ('waiting','accepted','rejected')),
  reason varchar(500),
  decided_by uuid,
  decided_at timestamptz,
  CHECK (num_nonnulls(card_id,hold_id)=1),
  CHECK (status<>'rejected' OR reason IS NOT NULL),
  CHECK (status='waiting' OR (decided_by IS NOT NULL AND decided_at IS NOT NULL))
);
CREATE TABLE advance (
  id uuid PRIMARY KEY,
  complaint_id uuid NOT NULL UNIQUE,
  debt integer NOT NULL,
  amount integer NOT NULL,
  status text NOT NULL CHECK (status IN ('proposed','approved','refused','transferred','recovered','lost')),
  proposed_by uuid NOT NULL,
  approved_by uuid,
  receipt_id uuid,
  recovered_amount integer NOT NULL,
  created_at timestamptz NOT NULL,
  CHECK (amount>0 AND amount<=500000 AND amount<=debt),
  CHECK (approved_by IS NULL OR approved_by<>proposed_by),
  CHECK (status NOT IN ('approved','transferred','recovered') OR approved_by IS NOT NULL)
);
CREATE TABLE incident (
  id uuid PRIMARY KEY,
  code varchar(12) NOT NULL UNIQUE,
  card_id uuid,
  province_id uuid NOT NULL,
  opened_by uuid,
  source text NOT NULL CHECK (source IN ('sos','not_started','late_no_contact','not_ended','stop_request','phone_call')),
  level text NOT NULL CHECK (level IN ('red','yellow','green')),
  status text NOT NULL CHECK (status IN ('new','taken','handling','closed','false_alarm')),
  location geography,
  located_at timestamptz,
  taken_by uuid,
  taken_at timestamptz,
  closed_reason varchar(500),
  legal_hold boolean NOT NULL,
  created_at timestamptz NOT NULL,
  CHECK (status<>'closed' OR closed_reason IS NOT NULL)
);
CREATE TABLE incident_alert (
  id uuid PRIMARY KEY,
  incident_id uuid NOT NULL,
  account_id uuid NOT NULL,
  tier text NOT NULL CHECK (tier IN ('primary','backup','owner')),
  channel text NOT NULL CHECK (channel IN ('app','call','sms')),
  sent_at timestamptz NOT NULL,
  answered_at timestamptz
);
CREATE TABLE incident_step (
  id uuid PRIMARY KEY,
  incident_id uuid NOT NULL,
  account_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('call','decision','note','report_24h','report_7d')),
  body varchar(1000) NOT NULL,
  at timestamptz NOT NULL
);
CREATE TABLE task (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  kind varchar(50) NOT NULL,
  priority smallint NOT NULL,
  entity varchar(60) NOT NULL,
  entity_id uuid NOT NULL,
  assignee_id uuid,
  status text NOT NULL CHECK (status IN ('open','taken','done')),
  due_at timestamptz NOT NULL,
  handover_note varchar(1000)
);
CREATE TABLE notification (
  id uuid PRIMARY KEY,
  account_id uuid NOT NULL,
  kind varchar(50) NOT NULL,
  channel text NOT NULL CHECK (channel IN ('app','email','sms')),
  content varchar(500) NOT NULL,
  sent_at timestamptz,
  delivered_at timestamptz,
  read_at timestamptz
);
CREATE TABLE notification_setting (
  account_id uuid NOT NULL,
  kind varchar(50) NOT NULL,
  enabled boolean NOT NULL,
  PRIMARY KEY (account_id,kind)
);
CREATE TABLE province (
  id uuid PRIMARY KEY,
  code varchar(10) NOT NULL UNIQUE,
  name varchar(60) NOT NULL,
  status text NOT NULL CHECK (status IN ('coming','trial','open','paused')),
  cover_media_id uuid
);
CREATE TABLE province_text (
  province_id uuid NOT NULL,
  language varchar(10) NOT NULL,
  intro varchar(2000) NOT NULL,
  season_note varchar(1000),
  safety_note varchar(1000),
  PRIMARY KEY (province_id,language)
);
CREATE TABLE province_rule (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  max_deposit_percent smallint NOT NULL,
  deposit_hours smallint NOT NULL,
  group_deposit_hours smallint NOT NULL,
  rider_reply_minutes smallint NOT NULL,
  lodging_reply_minutes smallint NOT NULL,
  rider_urgent_hours smallint NOT NULL,
  rider_urgent_minutes smallint NOT NULL,
  lodging_today_minutes smallint NOT NULL,
  quiet_from time NOT NULL,
  quiet_until time NOT NULL,
  rider_cancel_hours smallint NOT NULL,
  lodging_cancel_days smallint NOT NULL,
  max_ride_hours smallint NOT NULL,
  peak_increase_percent smallint NOT NULL,
  effective_from timestamptz NOT NULL,
  approved_by uuid NOT NULL,
  CHECK (max_deposit_percent BETWEEN 0 AND 30)
);
CREATE TABLE price_cap (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  vehicle_type text NOT NULL CHECK (vehicle_type IN ('motorbike','car')),
  season text NOT NULL CHECK (season IN ('normal','peak')),
  amount integer NOT NULL,
  valid_from date NOT NULL,
  approved_by uuid NOT NULL,
  UNIQUE (province_id,vehicle_type,season,valid_from)
);
CREATE TABLE peak_season (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  name varchar(80) NOT NULL,
  starts_on date NOT NULL,
  ends_on date NOT NULL,
  CHECK (ends_on>=starts_on)
);
CREATE TABLE required_document (
  province_id uuid NOT NULL,
  partner_type text NOT NULL CHECK (partner_type IN ('rider','car_company','lodging','eatery')),
  document_type varchar(80) NOT NULL,
  mandatory boolean NOT NULL,
  PRIMARY KEY (province_id,partner_type,document_type)
);
CREATE TABLE document_issuer (
  province_id uuid NOT NULL,
  document_type varchar(80) NOT NULL,
  issued_by varchar(150) NOT NULL,
  PRIMARY KEY (province_id,document_type)
);
CREATE TABLE place (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  name varchar(100) NOT NULL,
  kind text NOT NULL CHECK (kind IN ('viewpoint','market','village','museum','town','rest_stop')),
  location geography NOT NULL,
  priority text NOT NULL CHECK (priority IN ('must','worth','if_time')),
  stay_minutes smallint NOT NULL,
  checked_by uuid NOT NULL,
  checked_at date NOT NULL,
  is_active boolean NOT NULL,
  CHECK (stay_minutes BETWEEN 0 AND 720)
);
CREATE TABLE place_text (
  place_id uuid NOT NULL,
  language varchar(10) NOT NULL,
  name varchar(100) NOT NULL,
  description varchar(2000),
  PRIMARY KEY (place_id,language)
);
CREATE TABLE support_point (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  name varchar(100) NOT NULL,
  kind text NOT NULL CHECK (kind IN ('hospital','clinic','police','repair','fuel','atm')),
  phone varchar(16),
  location geography NOT NULL,
  open_hours varchar(100),
  night_emergency boolean NOT NULL,
  last_called_at date,
  is_active boolean NOT NULL
);
CREATE TABLE signal_gap (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  road varchar(200) NOT NULL,
  area geography NOT NULL
);
CREATE TABLE road_alert (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  level text NOT NULL CHECK (level IN ('info','caution','stop')),
  road varchar(200) NOT NULL,
  area geography NOT NULL,
  body_vi varchar(1000) NOT NULL,
  body_en varchar(2000),
  source varchar(500) NOT NULL,
  starts_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','active','outdated','removed')),
  posted_by uuid NOT NULL,
  translation_checked_by uuid,
  CHECK (expires_at>starts_at),
  CHECK (NOT (level='stop' AND status='active') OR translation_checked_by IS NOT NULL)
);
CREATE TABLE road_report (
  id uuid PRIMARY KEY,
  reporter_id uuid NOT NULL,
  location geography NOT NULL,
  kind varchar(50) NOT NULL,
  media_id uuid,
  status text NOT NULL CHECK (status IN ('waiting','verified','refused')),
  alert_id uuid,
  verified_by uuid,
  created_at timestamptz NOT NULL
);
CREATE TABLE banner (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  page text NOT NULL CHECK (page IN ('home','province')),
  media_id uuid NOT NULL,
  link_to text NOT NULL CHECK (link_to IN ('plan','province','news','none')),
  starts_on date NOT NULL,
  ends_on date,
  is_active boolean NOT NULL,
  sort smallint NOT NULL,
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL,
  CHECK (ends_on IS NULL OR ends_on>=starts_on)
);
CREATE TABLE banner_text (
  banner_id uuid NOT NULL,
  language varchar(10) NOT NULL,
  title varchar(60) NOT NULL,
  PRIMARY KEY (banner_id,language)
);
CREATE TABLE article (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  cover_media_id uuid NOT NULL,
  status text NOT NULL CHECK (status IN ('draft','published','hidden')),
  published_at timestamptz,
  updated_by uuid NOT NULL,
  updated_at timestamptz NOT NULL,
  CHECK (status='draft' OR published_at IS NOT NULL)
);
CREATE TABLE article_text (
  article_id uuid NOT NULL,
  language varchar(10) NOT NULL,
  title varchar(120) NOT NULL,
  body varchar(20000) NOT NULL,
  PRIMARY KEY (article_id,language)
);
CREATE TABLE article_place (
  article_id uuid NOT NULL,
  place_id uuid NOT NULL,
  PRIMARY KEY (article_id,place_id)
);
CREATE TABLE media_credit (
  media_id uuid PRIMARY KEY NOT NULL,
  creator varchar(100) NOT NULL,
  basis text NOT NULL CHECK (basis IN ('own','permitted','open_licence','unknown')),
  note varchar(500),
  confirmed_by uuid,
  confirmed_at timestamptz,
  CHECK (basis='unknown' OR (confirmed_by IS NOT NULL AND confirmed_at IS NOT NULL))
);
CREATE TABLE travel_news (
  id uuid PRIMARY KEY,
  province_id uuid NOT NULL,
  source_url varchar(2000) NOT NULL,
  expires_on date NOT NULL,
  posted_by uuid NOT NULL
);
CREATE TABLE travel_news_text (
  news_id uuid NOT NULL,
  language varchar(10) NOT NULL,
  content varchar(1000) NOT NULL,
  PRIMARY KEY (news_id,language)
);
CREATE TABLE app_setting (
  key varchar(60) PRIMARY KEY,
  "value" jsonb NOT NULL,
  approved_by uuid NOT NULL,
  changed_at timestamptz NOT NULL
);
CREATE TABLE daily_metric (
  id uuid PRIMARY KEY,
  day date NOT NULL,
  province_id uuid NOT NULL,
  partner_id uuid,
  metric varchar(60) NOT NULL,
  "value" numeric NOT NULL,
  UNIQUE NULLS NOT DISTINCT (day,province_id,partner_id,metric)
);
ALTER TABLE account ADD FOREIGN KEY (disabled_by) REFERENCES account(id);
ALTER TABLE login_identity ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE device ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE verification_code ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE permission ADD FOREIGN KEY (resource) REFERENCES data_resource(code);
ALTER TABLE role_permission ADD FOREIGN KEY (role_code) REFERENCES role(code);
ALTER TABLE role_permission ADD FOREIGN KEY (permission_code) REFERENCES permission(code);
ALTER TABLE account_role ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE account_role ADD FOREIGN KEY (role_code) REFERENCES role(code);
ALTER TABLE account_role ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE account_role ADD FOREIGN KEY (granted_by) REFERENCES account(id);
ALTER TABLE staff ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE staff_conflict ADD FOREIGN KEY (staff_id) REFERENCES staff(id);
ALTER TABLE staff_conflict ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE duty_shift ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE duty_shift ADD FOREIGN KEY (staff_id) REFERENCES staff(id);
ALTER TABLE assist_grant ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE assist_grant ADD FOREIGN KEY (staff_id) REFERENCES staff(id);
ALTER TABLE assist_grant ADD FOREIGN KEY (code_id) REFERENCES verification_code(id);
ALTER TABLE access_log ADD FOREIGN KEY (account_id) REFERENCES account(id);
CREATE TRIGGER keep_access_log BEFORE UPDATE OR DELETE ON access_log FOR EACH ROW EXECUTE FUNCTION forbid_change();
ALTER TABLE audit_log ADD FOREIGN KEY (account_id) REFERENCES account(id);
CREATE TRIGGER keep_audit_log BEFORE UPDATE OR DELETE ON audit_log FOR EACH ROW EXECUTE FUNCTION forbid_change();
ALTER TABLE status_history ADD FOREIGN KEY (changed_by) REFERENCES account(id);
CREATE TRIGGER keep_status_history BEFORE UPDATE OR DELETE ON status_history FOR EACH ROW EXECUTE FUNCTION forbid_change();
ALTER TABLE customer ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE emergency_contact ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE consent ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE consent ADD FOREIGN KEY (policy_id) REFERENCES policy_version(id);
ALTER TABLE data_request ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE data_request ADD FOREIGN KEY (handled_by) REFERENCES staff(id);
ALTER TABLE province_signup ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE availability_alert ADD FOREIGN KEY (customer_id) REFERENCES customer(id);
ALTER TABLE availability_alert ADD FOREIGN KEY (rider_id) REFERENCES rider(id);
ALTER TABLE availability_alert ADD FOREIGN KEY (vehicle_id) REFERENCES vehicle(id);
ALTER TABLE availability_alert ADD FOREIGN KEY (room_type_id) REFERENCES room_type(id);
ALTER TABLE partner ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE partner ADD FOREIGN KEY (commitment_id) REFERENCES policy_version(id);
ALTER TABLE partner_language ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE partner_member ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE partner_member ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE partner_person ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE partner_document ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE partner_document ADD FOREIGN KEY (driver_id) REFERENCES driver(id);
ALTER TABLE partner_document ADD FOREIGN KEY (vehicle_id) REFERENCES vehicle(id);
ALTER TABLE partner_document ADD FOREIGN KEY (media_id) REFERENCES media(id);
ALTER TABLE partner_document ADD FOREIGN KEY (checked_by) REFERENCES staff(id);
ALTER TABLE partner_visit ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE partner_visit ADD FOREIGN KEY (staff_id) REFERENCES staff(id);
ALTER TABLE visit_check ADD FOREIGN KEY (visit_id) REFERENCES partner_visit(id);
ALTER TABLE payout_account ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE payout_account ADD FOREIGN KEY (authorization_id) REFERENCES media(id);
ALTER TABLE payout_account ADD FOREIGN KEY (international_qr_id) REFERENCES media(id);
ALTER TABLE payout_account ADD FOREIGN KEY (verified_by) REFERENCES staff(id);
CREATE UNIQUE INDEX ON payout_account(partner_id) WHERE status='verified';
CREATE TRIGGER lock_payout_account BEFORE UPDATE ON payout_account FOR EACH ROW WHEN ((OLD.bank,OLD.holder_name,OLD.holder,OLD.number_encrypted,OLD.number_last4) IS DISTINCT FROM (NEW.bank,NEW.holder_name,NEW.holder,NEW.number_encrypted,NEW.number_last4)) EXECUTE FUNCTION forbid_change();
ALTER TABLE rider ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE rider_route ADD FOREIGN KEY (rider_id) REFERENCES rider(id);
ALTER TABLE driver ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE driver_language ADD FOREIGN KEY (driver_id) REFERENCES driver(id);
ALTER TABLE vehicle ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE calendar_day ADD FOREIGN KEY (rider_id) REFERENCES rider(id);
ALTER TABLE calendar_day ADD FOREIGN KEY (vehicle_id) REFERENCES vehicle(id);
ALTER TABLE calendar_day ADD FOREIGN KEY (driver_id) REFERENCES driver(id);
ALTER TABLE calendar_day ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE lodging ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE lodging_amenity ADD FOREIGN KEY (lodging_id) REFERENCES lodging(id);
ALTER TABLE room_type ADD FOREIGN KEY (lodging_id) REFERENCES lodging(id);
ALTER TABLE room_day ADD FOREIGN KEY (room_type_id) REFERENCES room_type(id);
ALTER TABLE eatery ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE eatery_hour ADD FOREIGN KEY (eatery_id) REFERENCES eatery(id);
ALTER TABLE dish ADD FOREIGN KEY (eatery_id) REFERENCES eatery(id);
ALTER TABLE dish_tag ADD FOREIGN KEY (dish_id) REFERENCES dish(id);
ALTER TABLE dish_allergen ADD FOREIGN KEY (dish_id) REFERENCES dish(id);
ALTER TABLE price_list ADD FOREIGN KEY (rider_id) REFERENCES rider(id);
ALTER TABLE price_list ADD FOREIGN KEY (vehicle_id) REFERENCES vehicle(id);
ALTER TABLE price_list ADD FOREIGN KEY (room_type_id) REFERENCES room_type(id);
ALTER TABLE price_list ADD FOREIGN KEY (created_by) REFERENCES account(id);
CREATE TRIGGER lock_price_list BEFORE UPDATE ON price_list FOR EACH ROW WHEN ((OLD.rider_id,OLD.vehicle_id,OLD.room_type_id,OLD.kind,OLD.amount,OLD.valid_from) IS DISTINCT FROM (NEW.rider_id,NEW.vehicle_id,NEW.room_type_id,NEW.kind,NEW.amount,NEW.valid_from)) EXECUTE FUNCTION forbid_change();
ALTER TABLE price_include ADD FOREIGN KEY (price_id) REFERENCES price_list(id);
CREATE TRIGGER keep_price_include BEFORE UPDATE OR DELETE ON price_include FOR EACH ROW EXECUTE FUNCTION forbid_change();
ALTER TABLE extra_price ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE extra_price ADD FOREIGN KEY (place_id) REFERENCES place(id);
ALTER TABLE content_review ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE content_review ADD FOREIGN KEY (reviewed_by) REFERENCES account(id);
ALTER TABLE media ADD FOREIGN KEY (uploaded_by) REFERENCES account(id);
ALTER TABLE media_link ADD FOREIGN KEY (media_id) REFERENCES media(id);
ALTER TABLE media_link ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE media_link ADD FOREIGN KEY (vehicle_id) REFERENCES vehicle(id);
ALTER TABLE media_link ADD FOREIGN KEY (room_type_id) REFERENCES room_type(id);
ALTER TABLE media_link ADD FOREIGN KEY (dish_id) REFERENCES dish(id);
ALTER TABLE media_link ADD FOREIGN KEY (place_id) REFERENCES place(id);
ALTER TABLE media_link ADD FOREIGN KEY (review_id) REFERENCES review(id);
ALTER TABLE media_link ADD FOREIGN KEY (complaint_id) REFERENCES complaint(id);
ALTER TABLE trip ADD FOREIGN KEY (customer_id) REFERENCES customer(id);
ALTER TABLE trip_member ADD FOREIGN KEY (trip_id) REFERENCES trip(id);
ALTER TABLE trip_member ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE trip_stop ADD FOREIGN KEY (trip_id) REFERENCES trip(id);
ALTER TABLE trip_stop ADD FOREIGN KEY (place_id) REFERENCES place(id);
ALTER TABLE trip_stop ADD FOREIGN KEY (eatery_id) REFERENCES eatery(id);
ALTER TABLE own_stay ADD FOREIGN KEY (trip_id) REFERENCES trip(id);
ALTER TABLE trip_share ADD FOREIGN KEY (trip_id) REFERENCES trip(id);
ALTER TABLE trip_card ADD FOREIGN KEY (trip_id) REFERENCES trip(id);
ALTER TABLE trip_card ADD FOREIGN KEY (member_id) REFERENCES trip_member(id);
ALTER TABLE trip_card ADD FOREIGN KEY (rider_id) REFERENCES rider(id);
ALTER TABLE trip_card ADD FOREIGN KEY (vehicle_id) REFERENCES vehicle(id);
ALTER TABLE trip_card ADD FOREIGN KEY (driver_id) REFERENCES driver(id);
ALTER TABLE trip_card ADD FOREIGN KEY (price_id) REFERENCES price_list(id);
ALTER TABLE trip_card ADD FOREIGN KEY (policy_id) REFERENCES policy_version(id);
ALTER TABLE room_hold ADD FOREIGN KEY (trip_id) REFERENCES trip(id);
ALTER TABLE room_hold ADD FOREIGN KEY (room_type_id) REFERENCES room_type(id);
ALTER TABLE room_hold ADD FOREIGN KEY (price_id) REFERENCES price_list(id);
ALTER TABLE room_hold ADD FOREIGN KEY (policy_id) REFERENCES policy_version(id);
ALTER TABLE change_request ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE change_request ADD FOREIGN KEY (hold_id) REFERENCES room_hold(id);
ALTER TABLE change_request ADD FOREIGN KEY (proposed_by) REFERENCES account(id);
ALTER TABLE reconfirm ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE reconfirm ADD FOREIGN KEY (hold_id) REFERENCES room_hold(id);
ALTER TABLE reconfirm ADD FOREIGN KEY (called_by) REFERENCES staff(id);
ALTER TABLE trip_event ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE trip_event ADD FOREIGN KEY (by_account) REFERENCES account(id);
ALTER TABLE extra_charge ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE extra_charge ADD FOREIGN KEY (hold_id) REFERENCES room_hold(id);
ALTER TABLE deposit ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE deposit ADD FOREIGN KEY (hold_id) REFERENCES room_hold(id);
ALTER TABLE deposit ADD FOREIGN KEY (payout_id) REFERENCES payout_account(id);
ALTER TABLE deposit ADD FOREIGN KEY (checked_by) REFERENCES staff(id);
ALTER TABLE deposit_proof ADD FOREIGN KEY (deposit_id) REFERENCES deposit(id);
ALTER TABLE deposit_proof ADD FOREIGN KEY (media_id) REFERENCES media(id);
ALTER TABLE deposit_proof ADD FOREIGN KEY (sent_by) REFERENCES account(id);
ALTER TABLE final_payment ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE final_payment ADD FOREIGN KEY (hold_id) REFERENCES room_hold(id);
ALTER TABLE final_payment ADD FOREIGN KEY (resolved_by) REFERENCES staff(id);
ALTER TABLE location_point ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE conversation ADD FOREIGN KEY (customer_id) REFERENCES customer(id);
ALTER TABLE conversation ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE conversation ADD FOREIGN KEY (trip_id) REFERENCES trip(id);
ALTER TABLE conversation ADD FOREIGN KEY (blocked_by) REFERENCES account(id);
ALTER TABLE message ADD FOREIGN KEY (conversation_id) REFERENCES conversation(id);
ALTER TABLE message ADD FOREIGN KEY (sender_id) REFERENCES account(id);
ALTER TABLE message ADD FOREIGN KEY (media_id) REFERENCES media(id);
ALTER TABLE message_translation ADD FOREIGN KEY (message_id) REFERENCES message(id);
ALTER TABLE ai_usage ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE review ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE review ADD FOREIGN KEY (hold_id) REFERENCES room_hold(id);
ALTER TABLE review ADD FOREIGN KEY (trip_id) REFERENCES trip(id);
ALTER TABLE review ADD FOREIGN KEY (eatery_id) REFERENCES eatery(id);
ALTER TABLE review_score ADD FOREIGN KEY (review_id) REFERENCES review(id);
ALTER TABLE guest_note ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE guest_note ADD FOREIGN KEY (hold_id) REFERENCES room_hold(id);
ALTER TABLE guest_note ADD FOREIGN KEY (author_id) REFERENCES account(id);
ALTER TABLE content_report ADD FOREIGN KEY (reporter_id) REFERENCES account(id);
ALTER TABLE content_report ADD FOREIGN KEY (message_id) REFERENCES message(id);
ALTER TABLE content_report ADD FOREIGN KEY (review_id) REFERENCES review(id);
ALTER TABLE content_report ADD FOREIGN KEY (handled_by) REFERENCES account(id);
ALTER TABLE complaint ADD FOREIGN KEY (opened_by) REFERENCES account(id);
ALTER TABLE complaint ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE complaint ADD FOREIGN KEY (hold_id) REFERENCES room_hold(id);
ALTER TABLE complaint ADD FOREIGN KEY (trip_id) REFERENCES trip(id);
ALTER TABLE complaint ADD FOREIGN KEY (eatery_id) REFERENCES eatery(id);
ALTER TABLE complaint ADD FOREIGN KEY (handler_id) REFERENCES staff(id);
ALTER TABLE complaint ADD FOREIGN KEY (reviewer_id) REFERENCES staff(id);
ALTER TABLE complaint_statement ADD FOREIGN KEY (complaint_id) REFERENCES complaint(id);
ALTER TABLE complaint_statement ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE violation ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
ALTER TABLE violation ADD FOREIGN KEY (complaint_id) REFERENCES complaint(id);
ALTER TABLE violation ADD FOREIGN KEY (decided_by) REFERENCES staff(id);
ALTER TABLE violation ADD FOREIGN KEY (approved_by) REFERENCES account(id);
ALTER TABLE absence_report ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE absence_report ADD FOREIGN KEY (hold_id) REFERENCES room_hold(id);
ALTER TABLE absence_report ADD FOREIGN KEY (first_media_id) REFERENCES media(id);
ALTER TABLE absence_report ADD FOREIGN KEY (proof_media_id) REFERENCES media(id);
ALTER TABLE absence_report ADD FOREIGN KEY (decided_by) REFERENCES account(id);
ALTER TABLE advance ADD FOREIGN KEY (complaint_id) REFERENCES complaint(id);
ALTER TABLE advance ADD FOREIGN KEY (proposed_by) REFERENCES account(id);
ALTER TABLE advance ADD FOREIGN KEY (approved_by) REFERENCES account(id);
ALTER TABLE advance ADD FOREIGN KEY (receipt_id) REFERENCES media(id);
CREATE TRIGGER cap_advance BEFORE INSERT OR UPDATE ON advance FOR EACH ROW EXECUTE FUNCTION check_advance_cap();
ALTER TABLE incident ADD FOREIGN KEY (card_id) REFERENCES trip_card(id);
ALTER TABLE incident ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE incident ADD FOREIGN KEY (opened_by) REFERENCES account(id);
ALTER TABLE incident ADD FOREIGN KEY (taken_by) REFERENCES staff(id);
ALTER TABLE incident_alert ADD FOREIGN KEY (incident_id) REFERENCES incident(id);
ALTER TABLE incident_alert ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE incident_step ADD FOREIGN KEY (incident_id) REFERENCES incident(id);
ALTER TABLE incident_step ADD FOREIGN KEY (account_id) REFERENCES account(id);
CREATE TRIGGER keep_incident_step BEFORE UPDATE OR DELETE ON incident_step FOR EACH ROW EXECUTE FUNCTION forbid_change();
ALTER TABLE task ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE task ADD FOREIGN KEY (assignee_id) REFERENCES staff(id);
ALTER TABLE notification ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE notification_setting ADD FOREIGN KEY (account_id) REFERENCES account(id);
ALTER TABLE province ADD FOREIGN KEY (cover_media_id) REFERENCES media(id);
ALTER TABLE province_text ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE province_rule ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE province_rule ADD FOREIGN KEY (approved_by) REFERENCES account(id);
ALTER TABLE price_cap ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE price_cap ADD FOREIGN KEY (approved_by) REFERENCES account(id);
ALTER TABLE peak_season ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE required_document ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE document_issuer ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE place ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE place ADD FOREIGN KEY (checked_by) REFERENCES staff(id);
ALTER TABLE place_text ADD FOREIGN KEY (place_id) REFERENCES place(id);
ALTER TABLE support_point ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE signal_gap ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE road_alert ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE road_alert ADD FOREIGN KEY (posted_by) REFERENCES staff(id);
ALTER TABLE road_alert ADD FOREIGN KEY (translation_checked_by) REFERENCES staff(id);
ALTER TABLE road_report ADD FOREIGN KEY (reporter_id) REFERENCES account(id);
ALTER TABLE road_report ADD FOREIGN KEY (media_id) REFERENCES media(id);
ALTER TABLE road_report ADD FOREIGN KEY (alert_id) REFERENCES road_alert(id);
ALTER TABLE road_report ADD FOREIGN KEY (verified_by) REFERENCES staff(id);
ALTER TABLE banner ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE banner ADD FOREIGN KEY (media_id) REFERENCES media(id);
ALTER TABLE banner ADD FOREIGN KEY (updated_by) REFERENCES account(id);
ALTER TABLE banner_text ADD FOREIGN KEY (banner_id) REFERENCES banner(id);
ALTER TABLE article ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE article ADD FOREIGN KEY (cover_media_id) REFERENCES media(id);
ALTER TABLE article ADD FOREIGN KEY (updated_by) REFERENCES account(id);
ALTER TABLE article_text ADD FOREIGN KEY (article_id) REFERENCES article(id);
ALTER TABLE article_place ADD FOREIGN KEY (article_id) REFERENCES article(id);
ALTER TABLE article_place ADD FOREIGN KEY (place_id) REFERENCES place(id);
ALTER TABLE media_credit ADD FOREIGN KEY (media_id) REFERENCES media(id);
ALTER TABLE media_credit ADD FOREIGN KEY (confirmed_by) REFERENCES account(id);
ALTER TABLE travel_news ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE travel_news ADD FOREIGN KEY (posted_by) REFERENCES account(id);
ALTER TABLE travel_news_text ADD FOREIGN KEY (news_id) REFERENCES travel_news(id);
ALTER TABLE app_setting ADD FOREIGN KEY (approved_by) REFERENCES account(id);
ALTER TABLE daily_metric ADD FOREIGN KEY (province_id) REFERENCES province(id);
ALTER TABLE daily_metric ADD FOREIGN KEY (partner_id) REFERENCES partner(id);
-- Khung xem: thông tin suy ra được thì tính ở đây, không lưu thêm
CREATE VIEW trip_card_view AS SELECT c.*,p.id AS partner_id,p.province_id,l.amount AS day_price,l.amount*c.days+c.surcharge AS total,l.amount*c.days+c.surcharge-coalesce(c.platform_fee,0) AS partner_net
 FROM trip_card c JOIN price_list l ON l.id=c.price_id LEFT JOIN rider r ON r.id=c.rider_id LEFT JOIN vehicle v ON v.id=c.vehicle_id JOIN partner p ON p.id=coalesce(r.partner_id,v.partner_id);
CREATE VIEW room_hold_view AS SELECT h.*,p.id AS partner_id,p.province_id,l.amount AS night_price,l.amount*h.nights*h.units AS total,l.amount*h.nights*h.units-coalesce(h.platform_fee,0) AS partner_net
 FROM room_hold h JOIN price_list l ON l.id=h.price_id JOIN room_type t ON t.id=h.room_type_id JOIN lodging g ON g.id=t.lodging_id JOIN partner p ON p.id=g.partner_id;
CREATE VIEW complaint_view AS SELECT k.*,p.id AS partner_id,p.province_id FROM complaint k LEFT JOIN trip_card_view c ON c.id=k.card_id LEFT JOIN room_hold_view h ON h.id=k.hold_id LEFT JOIN eatery e ON e.id=k.eatery_id JOIN partner p ON p.id=coalesce(c.partner_id,h.partner_id,e.partner_id);
CREATE VIEW violation_view AS SELECT v.id,coalesce(v.partner_id,k.partner_id) AS partner_id,v.complaint_id,v.kind,v.occurrence,v.action,v.decided_at FROM violation v LEFT JOIN complaint_view k ON k.id=v.complaint_id;
CREATE VIEW absence_view AS SELECT a.*,coalesce(c.partner_id,h.partner_id) AS partner_id FROM absence_report a LEFT JOIN trip_card_view c ON c.id=a.card_id LEFT JOIN room_hold_view h ON h.id=a.hold_id;
CREATE VIEW rider_profile_view AS SELECT r.id AS rider_id,p.id AS partner_id,p.province_id,p.display_name,p.status,p.payment_mode,p.instant_accept,r.intro,r.riding_since,
 ARRAY(SELECT language FROM partner_language x WHERE x.partner_id=p.id ORDER BY 1) AS languages,
 ARRAY(SELECT route FROM rider_route x WHERE x.rider_id=r.id ORDER BY 1) AS routes,
 g.price_id,g.day_price,z.score,z.reviews
 FROM rider r JOIN partner p ON p.id=r.partner_id
 LEFT JOIN LATERAL (SELECT l.id AS price_id,l.amount AS day_price FROM price_list l WHERE l.rider_id=r.id AND l.kind='normal' AND l.valid_from<=current_date AND (l.valid_to IS NULL OR l.valid_to>=current_date) ORDER BY l.valid_from DESC LIMIT 1) g ON true
 LEFT JOIN LATERAL (SELECT round(avg(s.score),1) AS score,count(DISTINCT w.id) AS reviews FROM trip_card c JOIN review w ON w.card_id=c.id AND w.status='visible' JOIN review_score s ON s.review_id=w.id WHERE c.rider_id=r.id) z ON true;
CREATE VIEW lodging_profile_view AS SELECT g.id AS lodging_id,p.id AS partner_id,p.province_id,p.display_name,p.status,p.payment_mode,p.instant_accept,g.kind,g.address,g.checkin_from,g.checkout_until,g.late_arrival,
 ARRAY(SELECT amenity FROM lodging_amenity x WHERE x.lodging_id=g.id ORDER BY 1) AS amenities,
 ARRAY(SELECT language FROM partner_language x WHERE x.partner_id=p.id ORDER BY 1) AS languages,z.score,z.reviews
 FROM lodging g JOIN partner p ON p.id=g.partner_id
 LEFT JOIN LATERAL (SELECT round(avg(s.score),1) AS score,count(DISTINCT w.id) AS reviews FROM room_type t JOIN room_hold h ON h.room_type_id=t.id JOIN review w ON w.hold_id=h.id AND w.status='visible' JOIN review_score s ON s.review_id=w.id WHERE t.lodging_id=g.id) z ON true;
CREATE VIEW dish_view AS SELECT d.*,ARRAY(SELECT tag FROM dish_tag x WHERE x.dish_id=d.id ORDER BY 1) AS tags,ARRAY(SELECT allergen FROM dish_allergen x WHERE x.dish_id=d.id ORDER BY 1) AS allergens FROM dish d;
-- Xế đang hoạt động, có giá, rảnh đủ mọi ngày của chuyến (BR-34)
CREATE FUNCTION free_riders(tinh uuid,tu_ngay date,so_ngay int) RETURNS SETOF rider_profile_view LANGUAGE sql STABLE AS $$
 SELECT v.* FROM rider_profile_view v WHERE v.province_id=tinh AND v.status='active' AND v.day_price IS NOT NULL
 AND NOT EXISTS (SELECT 1 FROM calendar_day c WHERE c.rider_id=v.rider_id AND c.day>=tu_ngay AND c.day<tu_ngay+so_ngay)
 ORDER BY v.score DESC NULLS LAST,v.instant_accept DESC,v.reviews DESC $$;
-- Chú thích
COMMENT ON TABLE account IS 'Tài khoản, dùng chung cho mọi vai trò';
COMMENT ON COLUMN account."id" IS 'Mã tài khoản';
COMMENT ON COLUMN account."display_name" IS 'Tên gọi do người dùng đặt';
COMMENT ON COLUMN account."email" IS 'Khách và nhân viên thường dùng; đối tác có thể trống';
COMMENT ON COLUMN account."phone" IS 'Đối tác thường dùng; xác nhận bằng mã';
COMMENT ON COLUMN account."language" IS 'Ngôn ngữ hiển thị, ví dụ vi, en';
COMMENT ON COLUMN account."status" IS 'Đang dùng, bị vô hiệu hóa, xóa mềm, đã xóa thật. Khóa tạm xem locked_until';
COMMENT ON COLUMN account."email_verified_at" IS 'Lúc xác nhận email';
COMMENT ON COLUMN account."phone_verified_at" IS 'Lúc xác nhận số điện thoại';
COMMENT ON COLUMN account."failed_logins" IS 'Số lần đăng nhập sai liên tiếp, 5 lần thì tạm khóa';
COMMENT ON COLUMN account."locked_until" IS 'Khóa tạm tới lúc nào, tự mở; trống hoặc đã qua giờ là không khóa';
COMMENT ON COLUMN account."disabled_at" IS 'Lúc bị vô hiệu hóa';
COMMENT ON COLUMN account."disabled_by" IS 'Quản trị nào vô hiệu hóa';
COMMENT ON COLUMN account."disabled_reason" IS 'Lý do: vi phạm, nghỉ việc, nghi bị chiếm tài khoản';
COMMENT ON COLUMN account."delete_requested_at" IS 'Lúc chính chủ xin xóa, bắt đầu xóa mềm';
COMMENT ON COLUMN account."purge_after" IS 'Ngày xóa thật, 7 ngày sau; trống khi còn vướng chuyến, tiền hoặc khiếu nại';
COMMENT ON COLUMN account."created_at" IS 'Lúc tạo';
COMMENT ON TABLE login_identity IS 'Cách đăng nhập của tài khoản';
COMMENT ON COLUMN login_identity."id" IS 'Mã';
COMMENT ON COLUMN login_identity."account_id" IS 'Của tài khoản nào';
COMMENT ON COLUMN login_identity."provider" IS 'Một tài khoản nối được nhiều cách đăng nhập';
COMMENT ON COLUMN login_identity."subject" IS 'Mã người dùng do Google, Apple cấp. Đăng nhập bằng email, số điện thoại thì để trống, lấy từ bảng account';
COMMENT ON COLUMN login_identity."secret_hash" IS 'Mật khẩu nếu có, băm Argon2id, không đọc ngược được';
COMMENT ON COLUMN login_identity."created_at" IS 'Lúc nối';
COMMENT ON TABLE device IS 'Thiết bị và phiên đăng nhập';
COMMENT ON COLUMN device."id" IS 'Mã';
COMMENT ON COLUMN device."account_id" IS 'Của ai';
COMMENT ON COLUMN device."platform" IS 'Loại máy';
COMMENT ON COLUMN device."push_token" IS 'Địa chỉ gửi thông báo tới máy';
COMMENT ON COLUMN device."session_hash" IS 'Phiên đăng nhập, băm SHA-256';
COMMENT ON COLUMN device."last_seen_at" IS 'Lần dùng gần nhất';
COMMENT ON COLUMN device."expires_at" IS 'Hết phiên thì phải đăng nhập lại';
COMMENT ON COLUMN device."revoked_at" IS 'Đăng xuất từ xa khi mất máy';
COMMENT ON TABLE verification_code IS 'Mã xác nhận gửi về máy';
COMMENT ON COLUMN verification_code."id" IS 'Mã';
COMMENT ON COLUMN verification_code."account_id" IS 'Trống khi chưa có tài khoản';
COMMENT ON COLUMN verification_code."target" IS 'Số điện thoại hoặc email nhận mã';
COMMENT ON COLUMN verification_code."purpose" IS 'Dùng để làm gì; assist là đồng ý cho văn phòng làm hộ';
COMMENT ON COLUMN verification_code."code_hash" IS 'Mã băm HMAC-SHA256 kèm khóa bí mật cất ngoài cơ sở dữ liệu; luôn dài 64 ký tự';
COMMENT ON COLUMN verification_code."attempts" IS 'Số lần nhập sai';
COMMENT ON COLUMN verification_code."expires_at" IS 'Hết hạn sau vài phút';
COMMENT ON COLUMN verification_code."used_at" IS 'Mỗi mã dùng một lần';
COMMENT ON TABLE role IS 'Vai trò';
COMMENT ON COLUMN role."code" IS 'customer, partner, office, admin, owner, privacy, technical';
COMMENT ON COLUMN role."name" IS 'Tên hiển thị';
COMMENT ON COLUMN role."scope" IS 'Phạm vi: của mình, theo tỉnh, toàn hệ thống';
COMMENT ON TABLE data_resource IS 'Nhóm dữ liệu và mức bảo vệ';
COMMENT ON COLUMN data_resource."code" IS 'Ví dụ document, card, location';
COMMENT ON COLUMN data_resource."name" IS 'Tên hiển thị';
COMMENT ON COLUMN data_resource."sensitivity" IS 'Mức của dữ liệu, ghi một lần cho cả nhóm';
COMMENT ON TABLE permission IS 'Từng quyền nhỏ';
COMMENT ON COLUMN permission."code" IS 'Ví dụ document.view, card.accept, advance.approve';
COMMENT ON COLUMN permission."resource" IS 'Nhóm dữ liệu';
COMMENT ON COLUMN permission."action" IS 'Không có quyền xóa: dữ liệu hết hạn do hệ thống xóa';
COMMENT ON COLUMN permission."needs_reason" IS 'Bật thì phải chọn lý do trước khi mở';
COMMENT ON TABLE role_permission IS 'Vai trò nào có quyền nào';
COMMENT ON COLUMN role_permission."role_code" IS 'Vai trò';
COMMENT ON COLUMN role_permission."permission_code" IS 'Quyền';
COMMENT ON COLUMN role_permission."condition" IS 'Của mình, chuyến liên quan, tỉnh mình, khi có vụ đang mở, tất cả';
COMMENT ON TABLE account_role IS 'Gán vai trò cho tài khoản';
COMMENT ON COLUMN account_role."id" IS 'Mã';
COMMENT ON COLUMN account_role."account_id" IS 'Một tài khoản có nhiều vai trò';
COMMENT ON COLUMN account_role."role_code" IS 'Vai trò';
COMMENT ON COLUMN account_role."province_id" IS 'Bắt buộc với văn phòng; trống là toàn hệ thống';
COMMENT ON COLUMN account_role."granted_by" IS 'Ai cấp';
COMMENT ON COLUMN account_role."granted_at" IS 'Lúc cấp';
COMMENT ON COLUMN account_role."revoked_at" IS 'Lúc thu hồi; không xóa dòng để còn lịch sử';
COMMENT ON TABLE staff IS 'Hồ sơ nhân viên';
COMMENT ON COLUMN staff."id" IS 'Mã';
COMMENT ON COLUMN staff."account_id" IS 'Mỗi người một tài khoản, không dùng chung';
COMMENT ON COLUMN staff."full_name" IS 'Họ tên';
COMMENT ON COLUMN staff."work_phone" IS 'Số nhận SOS và liên lạc công việc';
COMMENT ON COLUMN staff."second_step_secret" IS 'Khóa của mã xác nhận thứ hai, mã hóa';
COMMENT ON COLUMN staff."status" IS 'Nghỉ việc thì vô hiệu hóa tài khoản trong ngày';
COMMENT ON COLUMN staff."ended_at" IS 'Ngày nghỉ';
COMMENT ON TABLE staff_conflict IS 'Người nhà của nhân viên là đối tác';
COMMENT ON COLUMN staff_conflict."staff_id" IS 'Nhân viên khai báo';
COMMENT ON COLUMN staff_conflict."partner_id" IS 'Đối tác liên quan; nhân viên không được xử lý hồ sơ này';
COMMENT ON COLUMN staff_conflict."relation" IS 'Quan hệ';
COMMENT ON COLUMN staff_conflict."declared_at" IS 'Lúc khai';
COMMENT ON TABLE duty_shift IS 'Lịch trực';
COMMENT ON COLUMN duty_shift."id" IS 'Mã';
COMMENT ON COLUMN duty_shift."province_id" IS 'Tỉnh';
COMMENT ON COLUMN duty_shift."staff_id" IS 'Người trực';
COMMENT ON COLUMN duty_shift."duty" IS 'Trực chính, dự phòng';
COMMENT ON COLUMN duty_shift."starts_at" IS 'Bắt đầu ca';
COMMENT ON COLUMN duty_shift."ends_at" IS 'Hết ca';
COMMENT ON TABLE assist_grant IS 'Đối tác cho văn phòng làm hộ';
COMMENT ON COLUMN assist_grant."id" IS 'Mã';
COMMENT ON COLUMN assist_grant."partner_id" IS 'Đối tác đồng ý';
COMMENT ON COLUMN assist_grant."staff_id" IS 'Người làm hộ';
COMMENT ON COLUMN assist_grant."code_id" IS 'Mã đối tác đã đọc';
COMMENT ON COLUMN assist_grant."scope" IS 'Chỉ bốn việc này. Không có đồng ý thẻ, giữ phòng, nhận cọc, đổi tài khoản ngân hàng';
COMMENT ON COLUMN assist_grant."granted_at" IS 'Lúc đồng ý';
COMMENT ON COLUMN assist_grant."expires_at" IS 'Hết phiên làm hộ';
COMMENT ON TABLE access_log IS 'Ai đã mở dữ liệu nhạy cảm';
COMMENT ON COLUMN access_log."id" IS 'Số thứ tự';
COMMENT ON COLUMN access_log."account_id" IS 'Ai mở';
COMMENT ON COLUMN access_log."resource" IS 'Giấy tờ, thông tin cá nhân, chat, vị trí, minh chứng cọc';
COMMENT ON COLUMN access_log."record_id" IS 'Hồ sơ nào';
COMMENT ON COLUMN access_log."reason" IS 'Lý do bắt buộc chọn; periodic_check chỉ dành cho chủ dự án';
COMMENT ON COLUMN access_log."case_id" IS 'Mã vụ đang xử lý';
COMMENT ON COLUMN access_log."at" IS 'Lúc mở';
COMMENT ON TABLE audit_log IS 'Nhật ký thao tác';
COMMENT ON COLUMN audit_log."id" IS 'Số thứ tự';
COMMENT ON COLUMN audit_log."account_id" IS 'Ai làm; trống là hệ thống tự làm';
COMMENT ON COLUMN audit_log."action" IS 'Làm gì';
COMMENT ON COLUMN audit_log."entity" IS 'Bảng nào';
COMMENT ON COLUMN audit_log."entity_id" IS 'Hồ sơ nào';
COMMENT ON COLUMN audit_log."before" IS 'Trước khi đổi; che trường nhạy cảm';
COMMENT ON COLUMN audit_log."after" IS 'Sau khi đổi; che trường nhạy cảm';
COMMENT ON COLUMN audit_log."reason" IS 'Lý do, kèm người làm hộ nếu có';
COMMENT ON COLUMN audit_log."at" IS 'Lúc nào';
COMMENT ON TABLE status_history IS 'Lịch sử đổi trạng thái của mọi hồ sơ';
COMMENT ON COLUMN status_history."id" IS 'Số thứ tự';
COMMENT ON COLUMN status_history."entity" IS 'Đối tác, thẻ, phiếu, cọc, khiếu nại, sự cố';
COMMENT ON COLUMN status_history."entity_id" IS 'Hồ sơ nào';
COMMENT ON COLUMN status_history."from_status" IS 'Từ';
COMMENT ON COLUMN status_history."to_status" IS 'Sang';
COMMENT ON COLUMN status_history."changed_by" IS 'Ai đổi; trống là hệ thống';
COMMENT ON COLUMN status_history."reason" IS 'Vì sao';
COMMENT ON COLUMN status_history."at" IS 'Lúc nào';
COMMENT ON TABLE customer IS 'Hồ sơ khách';
COMMENT ON COLUMN customer."id" IS 'Mã khách';
COMMENT ON COLUMN customer."account_id" IS 'Tài khoản';
COMMENT ON COLUMN customer."full_name" IS 'Bắt buộc trước khi gửi yêu cầu đầu tiên';
COMMENT ON COLUMN customer."nationality" IS 'Mã nước, dùng cho số liệu khách nước ngoài';
COMMENT ON COLUMN customer."contact_channel" IS 'Cách liên lạc dùng được ở Việt Nam';
COMMENT ON COLUMN customer."contact_value" IS 'Số hoặc tên tài khoản liên lạc';
COMMENT ON COLUMN customer."insurance_provider" IS 'Hãng bảo hiểm du lịch, không bắt buộc';
COMMENT ON COLUMN customer."insurance_number" IS 'Số bảo hiểm, chỉ mở khi có sự cố; mã hóa';
COMMENT ON COLUMN customer."transfer_only_until" IS 'Khách từng bỏ hẹn: tới ngày này chỉ gửi được nơi nhận cọc chuyển khoản';
COMMENT ON COLUMN customer."adult_confirmed_at" IS 'Khách tự xác nhận từ 18 tuổi; quy định cho người dưới 18 chờ chốt';
COMMENT ON COLUMN customer."created_at" IS 'Lúc tạo';
COMMENT ON TABLE emergency_contact IS 'Người liên hệ khẩn cấp của khách và xế';
COMMENT ON COLUMN emergency_contact."id" IS 'Mã';
COMMENT ON COLUMN emergency_contact."account_id" IS 'Của ai';
COMMENT ON COLUMN emergency_contact."name" IS 'Tên người liên hệ';
COMMENT ON COLUMN emergency_contact."phone" IS 'Số điện thoại kèm mã nước';
COMMENT ON COLUMN emergency_contact."relation" IS 'Quan hệ';
COMMENT ON COLUMN emergency_contact."language" IS 'Ngôn ngữ nói được, để văn phòng gọi';
COMMENT ON TABLE policy_version IS 'Các bản điều khoản, chính sách';
COMMENT ON COLUMN policy_version."id" IS 'Mã';
COMMENT ON COLUMN policy_version."kind" IS 'Loại văn bản';
COMMENT ON COLUMN policy_version."version" IS 'Số bản';
COMMENT ON COLUMN policy_version."language" IS 'Ngôn ngữ';
COMMENT ON COLUMN policy_version."content" IS 'Nội dung đầy đủ, không sửa sau khi áp dụng';
COMMENT ON COLUMN policy_version."effective_at" IS 'Áp dụng từ';
COMMENT ON TABLE consent IS 'Lần đồng ý xử lý dữ liệu';
COMMENT ON COLUMN consent."id" IS 'Mã';
COMMENT ON COLUMN consent."account_id" IS 'Ai đồng ý';
COMMENT ON COLUMN consent."purpose" IS 'Mỗi mục đích một lần đồng ý riêng';
COMMENT ON COLUMN consent."policy_id" IS 'Đồng ý với bản nào';
COMMENT ON COLUMN consent."granted_at" IS 'Lúc đồng ý';
COMMENT ON COLUMN consent."withdrawn_at" IS 'Lúc rút lại';
COMMENT ON TABLE data_request IS 'Yêu cầu về dữ liệu cá nhân';
COMMENT ON COLUMN data_request."id" IS 'Mã';
COMMENT ON COLUMN data_request."account_id" IS 'Ai yêu cầu';
COMMENT ON COLUMN data_request."kind" IS 'Xem, tải về, sửa, xóa, rút đồng ý';
COMMENT ON COLUMN data_request."status" IS 'Tình trạng';
COMMENT ON COLUMN data_request."detail" IS 'Nội dung yêu cầu';
COMMENT ON COLUMN data_request."received_at" IS 'Lúc nhận';
COMMENT ON COLUMN data_request."ack_due_at" IS 'Phản hồi trong 2 ngày làm việc';
COMMENT ON COLUMN data_request."due_at" IS 'Hạn làm xong, 10–20 ngày tùy việc';
COMMENT ON COLUMN data_request."hold_reason" IS 'Phần nào chưa xóa được, vì vụ nào';
COMMENT ON COLUMN data_request."handled_by" IS 'Người xử lý';
COMMENT ON COLUMN data_request."done_at" IS 'Lúc xong';
COMMENT ON TABLE data_breach IS 'Vụ lộ dữ liệu';
COMMENT ON COLUMN data_breach."id" IS 'Mã';
COMMENT ON COLUMN data_breach."found_at" IS 'Lúc phát hiện';
COMMENT ON COLUMN data_breach."description" IS 'Lộ gì, vì sao';
COMMENT ON COLUMN data_breach."affected_count" IS 'Số người bị ảnh hưởng';
COMMENT ON COLUMN data_breach."includes_location" IS 'Có dữ liệu vị trí thì phải báo người bị lộ';
COMMENT ON COLUMN data_breach."report_due_at" IS '72 giờ từ khi phát hiện';
COMMENT ON COLUMN data_breach."authority_notified_at" IS 'Lúc báo cơ quan chuyên trách';
COMMENT ON COLUMN data_breach."people_notified_at" IS 'Lúc báo người bị lộ';
COMMENT ON COLUMN data_breach."resolution" IS 'Cách khắc phục. Giữ hồ sơ ít nhất 5 năm';
COMMENT ON TABLE province_signup IS 'Email chờ tin mở tỉnh';
COMMENT ON COLUMN province_signup."id" IS 'Mã';
COMMENT ON COLUMN province_signup."province_id" IS 'Tỉnh quan tâm';
COMMENT ON COLUMN province_signup."email" IS 'Email nhận tin';
COMMENT ON COLUMN province_signup."created_at" IS 'Lúc đăng ký';
COMMENT ON COLUMN province_signup."unsubscribed_at" IS 'Lúc bỏ nhận tin';
COMMENT ON TABLE availability_alert IS 'Khách chờ báo khi ngày hoặc phòng trống lại';
COMMENT ON COLUMN availability_alert."id" IS 'Mã';
COMMENT ON COLUMN availability_alert."customer_id" IS 'Khách đăng ký';
COMMENT ON COLUMN availability_alert."rider_id" IS 'Xế đang bị giữ';
COMMENT ON COLUMN availability_alert."vehicle_id" IS 'Hoặc ô tô';
COMMENT ON COLUMN availability_alert."room_type_id" IS 'Hoặc loại phòng';
COMMENT ON COLUMN availability_alert."start_date" IS 'Từ ngày nào; qua ngày này thì tự xóa';
COMMENT ON COLUMN availability_alert."days" IS 'Số ngày hoặc số đêm';
COMMENT ON COLUMN availability_alert."created_at" IS 'Lúc đăng ký';
COMMENT ON COLUMN availability_alert."notified_at" IS 'Lúc đã báo, mỗi lần đăng ký báo một lần';
COMMENT ON TABLE partner IS 'Hồ sơ đối tác';
COMMENT ON COLUMN partner."id" IS 'Mã đối tác';
COMMENT ON COLUMN partner."province_id" IS 'Tỉnh hoạt động';
COMMENT ON COLUMN partner."type" IS 'Loại';
COMMENT ON COLUMN partner."display_name" IS 'Tên khách nhìn thấy';
COMMENT ON COLUMN partner."legal_name" IS 'Tên trên giấy tờ';
COMMENT ON COLUMN partner."contact_phone" IS 'Khách chỉ thấy sau khi đã xác nhận';
COMMENT ON COLUMN partner."status" IS 'Trạng thái, xem mục 9.1';
COMMENT ON COLUMN partner."payment_mode" IS 'Cách nhận tiền: cọc chuyển khoản, cọc tiền mặt khi gặp, không cọc';
COMMENT ON COLUMN partner."instant_accept" IS 'Đối tác bật “Nhận ngay”';
COMMENT ON COLUMN partner."instant_off_until" IS 'Bị tắt “Nhận ngay” tới ngày nào';
COMMENT ON COLUMN partner."calendar_checked_at" IS 'Lần gần nhất đối tác mở hoặc xác nhận lịch; quá 7 ngày thì hỏi lại';
COMMENT ON COLUMN partner."hidden_reason" IS 'Bắt buộc khi tạm ẩn';
COMMENT ON COLUMN partner."reopen_at" IS 'Ngày mở lại';
COMMENT ON COLUMN partner."commitment_id" IS 'Bản cam kết đã ký';
COMMENT ON COLUMN partner."committed_at" IS 'Lúc ký';
COMMENT ON COLUMN partner."created_at" IS 'Lúc tạo';
COMMENT ON TABLE partner_language IS 'Ngôn ngữ xế, chủ nhà nói được';
COMMENT ON COLUMN partner_language."partner_id" IS 'Đối tác';
COMMENT ON COLUMN partner_language."language" IS 'Mã ngôn ngữ, ví dụ vi, en';
COMMENT ON TABLE partner_member IS 'Ai được quản lý hồ sơ đối tác';
COMMENT ON COLUMN partner_member."partner_id" IS 'Đối tác';
COMMENT ON COLUMN partner_member."account_id" IS 'Tài khoản. Một người vừa là xế vừa có homestay thì có hai dòng';
COMMENT ON COLUMN partner_member."member_role" IS 'Chủ, hoặc người nhà phụ giúp';
COMMENT ON COLUMN partner_member."added_at" IS 'Lúc thêm';
COMMENT ON TABLE partner_person IS 'Thông tin cá nhân của người đứng tên';
COMMENT ON COLUMN partner_person."account_id" IS 'Người đứng tên. Một người có hai hồ sơ đối tác vẫn chỉ ghi một lần';
COMMENT ON COLUMN partner_person."full_name" IS 'Họ tên trên căn cước';
COMMENT ON COLUMN partner_person."gender" IS 'Giới tính trên căn cước';
COMMENT ON COLUMN partner_person."birth_date" IS 'Ngày sinh, để đối chiếu căn cước và bằng lái';
COMMENT ON COLUMN partner_person."home_address_encrypted" IS 'Địa chỉ nhà riêng, mã hóa. Khách không bao giờ thấy';
COMMENT ON COLUMN partner_person."updated_at" IS 'Lần sửa gần nhất';
COMMENT ON TABLE partner_document IS 'Giấy tờ';
COMMENT ON COLUMN partner_document."id" IS 'Mã';
COMMENT ON COLUMN partner_document."partner_id" IS 'Giấy của chính đối tác';
COMMENT ON COLUMN partner_document."driver_id" IS 'Hoặc của tài xế ô tô';
COMMENT ON COLUMN partner_document."vehicle_id" IS 'Hoặc của xe';
COMMENT ON COLUMN partner_document."type" IS 'Loại giấy';
COMMENT ON COLUMN partner_document."number_encrypted" IS 'Số giấy tờ, mã hóa';
COMMENT ON COLUMN partner_document."number_hash" IS 'Băm HMAC-SHA256 kèm khóa bí mật, để phát hiện một căn cước dùng cho hai hồ sơ';
COMMENT ON COLUMN partner_document."media_id" IS 'Ảnh trong kho mã hóa';
COMMENT ON COLUMN partner_document."expires_at" IS 'Nhắc trước 30 ngày';
COMMENT ON COLUMN partner_document."result" IS 'Kết quả kiểm tra';
COMMENT ON COLUMN partner_document."reason" IS 'Bắt buộc khi cần bổ sung hoặc không đạt';
COMMENT ON COLUMN partner_document."checked_by" IS 'Ai kiểm tra';
COMMENT ON COLUMN partner_document."checked_at" IS 'Lúc kiểm tra';
COMMENT ON TABLE partner_visit IS 'Lần gặp trực tiếp';
COMMENT ON COLUMN partner_visit."id" IS 'Mã';
COMMENT ON COLUMN partner_visit."partner_id" IS 'Đối tác';
COMMENT ON COLUMN partner_visit."staff_id" IS 'Nhân viên gặp';
COMMENT ON COLUMN partner_visit."scheduled_at" IS 'Giờ hẹn';
COMMENT ON COLUMN partner_visit."done_at" IS 'Lúc gặp xong';
COMMENT ON COLUMN partner_visit."result" IS 'Kết quả';
COMMENT ON COLUMN partner_visit."note" IS 'Ghi chú';
COMMENT ON TABLE visit_check IS 'Từng mục kiểm tra khi gặp';
COMMENT ON COLUMN visit_check."visit_id" IS 'Lần gặp';
COMMENT ON COLUMN visit_check."item" IS 'Bản gốc, xe, chạy thử, phòng, nước nóng, wifi, điện thoại';
COMMENT ON COLUMN visit_check."passed" IS 'Đạt hay không';
COMMENT ON COLUMN visit_check."note" IS 'Ghi chú';
COMMENT ON TABLE payout_account IS 'Tài khoản nhận cọc';
COMMENT ON COLUMN payout_account."id" IS 'Mã';
COMMENT ON COLUMN payout_account."partner_id" IS 'Đối tác';
COMMENT ON COLUMN payout_account."kind" IS 'Tài khoản ngân hàng hoặc Mobile Money';
COMMENT ON COLUMN payout_account."bank" IS 'Ngân hàng hoặc nhà mạng';
COMMENT ON COLUMN payout_account."holder_name" IS 'Phải khớp tên đối tác, cơ sở hoặc người nhà được ủy quyền';
COMMENT ON COLUMN payout_account."holder" IS 'Chính chủ, cơ sở, hay người nhà';
COMMENT ON COLUMN payout_account."authorization_id" IS 'Ảnh giấy ủy quyền, bắt buộc khi dùng tài khoản người nhà';
COMMENT ON COLUMN payout_account."number_encrypted" IS 'Số tài khoản, mã hóa';
COMMENT ON COLUMN payout_account."number_last4" IS 'Bốn số cuối để hiển thị';
COMMENT ON COLUMN payout_account."international_qr_id" IS 'Mã QR quốc tế nếu có';
COMMENT ON COLUMN payout_account."status" IS 'Chờ kiểm tra, đang dùng, đã thay';
COMMENT ON COLUMN payout_account."called_back_at" IS 'Lúc gọi lại số cũ để xác nhận khi đổi tài khoản';
COMMENT ON COLUMN payout_account."verified_by" IS 'Ai kiểm tra';
COMMENT ON TABLE rider IS 'Hồ sơ xế xe máy';
COMMENT ON COLUMN rider."id" IS 'Mã xế';
COMMENT ON COLUMN rider."partner_id" IS 'Đối tác';
COMMENT ON COLUMN rider."intro" IS 'Giới thiệu, khách đọc bản dịch';
COMMENT ON COLUMN rider."riding_since" IS 'Chạy xe từ năm nào';
COMMENT ON TABLE rider_route IS 'Cung đường xế quen';
COMMENT ON COLUMN rider_route."rider_id" IS 'Xế';
COMMENT ON COLUMN rider_route."route" IS 'Cung đường, ví dụ Đồng Văn – Mèo Vạc';
COMMENT ON TABLE driver IS 'Tài xế của đơn vị ô tô';
COMMENT ON COLUMN driver."id" IS 'Mã';
COMMENT ON COLUMN driver."partner_id" IS 'Đơn vị ô tô';
COMMENT ON COLUMN driver."full_name" IS 'Khách thấy tên gọi khi đã xác nhận';
COMMENT ON COLUMN driver."phone" IS 'Khách thấy khi đã xác nhận';
COMMENT ON COLUMN driver."status" IS 'Đang chạy, tạm nghỉ';
COMMENT ON TABLE driver_language IS 'Ngôn ngữ tài xế nói được';
COMMENT ON COLUMN driver_language."driver_id" IS 'Tài xế';
COMMENT ON COLUMN driver_language."language" IS 'Mã ngôn ngữ';
COMMENT ON TABLE vehicle IS 'Xe máy, ô tô';
COMMENT ON COLUMN vehicle."id" IS 'Mã';
COMMENT ON COLUMN vehicle."partner_id" IS 'Của xế hoặc đơn vị ô tô';
COMMENT ON COLUMN vehicle."type" IS 'Loại xe';
COMMENT ON COLUMN vehicle."model" IS 'Dòng xe';
COMMENT ON COLUMN vehicle."plate" IS 'Biển số, khách thấy khi đã xác nhận; không trùng';
COMMENT ON COLUMN vehicle."seats" IS 'Số khách chở được, xe máy là 1';
COMMENT ON COLUMN vehicle."status" IS 'Đang dùng, tạm nghỉ';
COMMENT ON TABLE calendar_day IS 'Lịch của xế, ô tô, tài xế';
COMMENT ON COLUMN calendar_day."id" IS 'Mã';
COMMENT ON COLUMN calendar_day."day" IS 'Ngày';
COMMENT ON COLUMN calendar_day."rider_id" IS 'Lịch của xế';
COMMENT ON COLUMN calendar_day."vehicle_id" IS 'Lịch của ô tô';
COMMENT ON COLUMN calendar_day."driver_id" IS 'Lịch của tài xế ô tô';
COMMENT ON COLUMN calendar_day."kind" IS 'Bận do tự đánh dấu, giữ tạm khi thẻ đang chờ, có chuyến khi thẻ đã xác nhận, bị khóa khi báo ốm hoặc hỏng xe. Không có dòng là trống';
COMMENT ON COLUMN calendar_day."card_id" IS 'Thẻ đang giữ tạm hoặc khóa ngày này';
COMMENT ON TABLE lodging IS 'Chỗ ở';
COMMENT ON COLUMN lodging."id" IS 'Mã';
COMMENT ON COLUMN lodging."partner_id" IS 'Đối tác';
COMMENT ON COLUMN lodging."kind" IS 'Loại';
COMMENT ON COLUMN lodging."address" IS 'Địa chỉ';
COMMENT ON COLUMN lodging."location" IS 'Vị trí văn phòng đã ghim';
COMMENT ON COLUMN lodging."road_note" IS 'Đường vào, khoảng cách tới đường chính';
COMMENT ON COLUMN lodging."checkin_from" IS 'Giờ nhận phòng';
COMMENT ON COLUMN lodging."checkout_until" IS 'Giờ trả phòng';
COMMENT ON COLUMN lodging."late_arrival" IS 'Nhận khách tới muộn không';
COMMENT ON COLUMN lodging."house_rules" IS 'Giờ yên tĩnh, hút thuốc, thú cưng';
COMMENT ON COLUMN lodging."night_contact_name" IS 'Người nhận khách ban đêm';
COMMENT ON COLUMN lodging."night_contact_phone" IS 'Khách thấy khi đã giữ phòng';
COMMENT ON TABLE lodging_amenity IS 'Tiện nghi của chỗ ở';
COMMENT ON COLUMN lodging_amenity."lodging_id" IS 'Chỗ ở';
COMMENT ON COLUMN lodging_amenity."amenity" IS 'Nước nóng, wifi, sưởi, chỗ để xe; thêm loại mới khi cần';
COMMENT ON TABLE room_type IS 'Loại phòng';
COMMENT ON COLUMN room_type."id" IS 'Mã';
COMMENT ON COLUMN room_type."lodging_id" IS 'Chỗ ở';
COMMENT ON COLUMN room_type."name" IS 'Tên phòng';
COMMENT ON COLUMN room_type."max_people" IS 'Số người tối đa';
COMMENT ON COLUMN room_type."bed" IS 'Loại giường';
COMMENT ON COLUMN room_type."private_bathroom" IS 'Vệ sinh riêng hay chung';
COMMENT ON COLUMN room_type."unit" IS 'Phòng tập thể tính theo giường';
COMMENT ON COLUMN room_type."total_units" IS 'Tổng số phòng hoặc giường';
COMMENT ON COLUMN room_type."is_active" IS 'Tắt là ngừng dùng: ẩn với khách, không xóa để hồ sơ cũ còn chỗ nối';
COMMENT ON TABLE room_day IS 'Phòng trống theo ngày';
COMMENT ON COLUMN room_day."room_type_id" IS 'Loại phòng';
COMMENT ON COLUMN room_day."day" IS 'Đêm nào';
COMMENT ON COLUMN room_day."open_units" IS 'Số mở cho nền tảng';
COMMENT ON COLUMN room_day."held_units" IS 'Số đã giữ, gồm cả giữ tạm khi phiếu đang chờ';
COMMENT ON COLUMN room_day."updated_at" IS 'Khách thấy “cập nhật hôm nay”';
COMMENT ON TABLE eatery IS 'Quán ăn';
COMMENT ON COLUMN eatery."id" IS 'Mã';
COMMENT ON COLUMN eatery."partner_id" IS 'Đối tác';
COMMENT ON COLUMN eatery."location" IS 'Vị trí đã ghim';
COMMENT ON COLUMN eatery."allergy_phrase_note" IS 'Câu mẫu tiếng Việt đưa cho quán xem';
COMMENT ON TABLE eatery_hour IS 'Giờ mở cửa của quán';
COMMENT ON COLUMN eatery_hour."eatery_id" IS 'Quán';
COMMENT ON COLUMN eatery_hour."weekday" IS 'Thứ trong tuần, 1 là thứ hai, 7 là chủ nhật';
COMMENT ON COLUMN eatery_hour."opens_at" IS 'Giờ mở';
COMMENT ON COLUMN eatery_hour."closes_at" IS 'Giờ đóng. Nghỉ trưa thì có hai dòng';
COMMENT ON TABLE dish IS 'Món ăn';
COMMENT ON COLUMN dish."id" IS 'Mã';
COMMENT ON COLUMN dish."eatery_id" IS 'Quán';
COMMENT ON COLUMN dish."name" IS 'Tên món';
COMMENT ON COLUMN dish."name_en" IS 'Tên tiếng Anh';
COMMENT ON COLUMN dish."price" IS 'Giá, số đồng nguyên';
COMMENT ON COLUMN dish."confirmed_at" IS 'Quán xác nhận giá gần nhất';
COMMENT ON COLUMN dish."is_active" IS 'Tắt là ngừng dùng: ẩn với khách, không xóa để hồ sơ cũ còn chỗ nối';
COMMENT ON TABLE dish_tag IS 'Nhãn của món';
COMMENT ON COLUMN dish_tag."dish_id" IS 'Món';
COMMENT ON COLUMN dish_tag."tag" IS 'Chay, không thịt heo; thêm loại mới khi cần';
COMMENT ON TABLE dish_allergen IS 'Thành phần dễ dị ứng trong món';
COMMENT ON COLUMN dish_allergen."dish_id" IS 'Món';
COMMENT ON COLUMN dish_allergen."allergen" IS 'Theo quán khai. Chọn từ danh sách cố định để lọc không sót vì gõ sai chữ';
COMMENT ON TABLE price_list IS 'Giá niêm yết, giữ mọi lần đổi';
COMMENT ON COLUMN price_list."id" IS 'Mỗi lần đổi giá là một dòng mới, không ghi đè';
COMMENT ON COLUMN price_list."rider_id" IS 'Giá của xế';
COMMENT ON COLUMN price_list."vehicle_id" IS 'Giá của ô tô';
COMMENT ON COLUMN price_list."room_type_id" IS 'Giá của loại phòng';
COMMENT ON COLUMN price_list."kind" IS 'Ngày thường, cao điểm, ngày chờ vì thời tiết';
COMMENT ON COLUMN price_list."amount" IS 'Mỗi ngày hoặc mỗi đêm, số đồng nguyên';
COMMENT ON COLUMN price_list."valid_from" IS 'Áp dụng từ';
COMMENT ON COLUMN price_list."valid_to" IS 'Áp dụng tới; trống là đang dùng';
COMMENT ON COLUMN price_list."confirmed_at" IS 'Lần gần nhất đối tác xác nhận giá còn đúng';
COMMENT ON COLUMN price_list."created_by" IS 'Ai nhập, kể cả người làm hộ';
COMMENT ON TABLE price_include IS 'Giá đã gồm những gì';
COMMENT ON COLUMN price_include."price_id" IS 'Dòng giá';
COMMENT ON COLUMN price_include."item" IS 'Xăng, ăn của xế, chỗ ngủ của xế, thuế, bữa sáng';
COMMENT ON COLUMN price_include."included" IS 'Đã gồm hay chưa gồm';
COMMENT ON TABLE extra_price IS 'Phụ phí và dịch vụ thêm';
COMMENT ON COLUMN extra_price."id" IS 'Mã';
COMMENT ON COLUMN extra_price."partner_id" IS 'Đối tác';
COMMENT ON COLUMN extra_price."kind" IS 'Trả khách nơi khác, bữa tối, giặt đồ, khác';
COMMENT ON COLUMN extra_price."name" IS 'Tên khoản';
COMMENT ON COLUMN extra_price."amount" IS 'Số đồng nguyên';
COMMENT ON COLUMN extra_price."place_id" IS 'Điểm trả, nếu là phụ phí trả nơi khác';
COMMENT ON COLUMN extra_price."is_active" IS 'Tắt là ngừng dùng: ẩn với khách, không xóa để hồ sơ cũ còn chỗ nối';
COMMENT ON TABLE content_review IS 'Bản sửa ảnh, mô tả chờ duyệt';
COMMENT ON COLUMN content_review."id" IS 'Mã';
COMMENT ON COLUMN content_review."partner_id" IS 'Đối tác';
COMMENT ON COLUMN content_review."target" IS 'Phần được sửa';
COMMENT ON COLUMN content_review."old_value" IS 'Bản cũ, vẫn hiện trong lúc chờ';
COMMENT ON COLUMN content_review."new_value" IS 'Bản mới';
COMMENT ON COLUMN content_review."status" IS 'Kết quả';
COMMENT ON COLUMN content_review."reason" IS 'Lý do trả lại';
COMMENT ON COLUMN content_review."reviewed_by" IS 'Ai duyệt';
COMMENT ON COLUMN content_review."due_at" IS 'Hạn 1 ngày làm việc';
COMMENT ON TABLE media IS 'Ảnh, video, ghi âm, tài liệu';
COMMENT ON COLUMN media."id" IS 'Mã';
COMMENT ON COLUMN media."uploaded_by" IS 'Ai tải lên';
COMMENT ON COLUMN media."kind" IS 'Loại tệp';
COMMENT ON COLUMN media."storage_key" IS 'Đường dẫn trong kho tệp, cơ sở dữ liệu không chứa ảnh';
COMMENT ON COLUMN media."sensitivity" IS 'Nhạy cảm thì nằm ở kho mã hóa riêng, mở bằng link tạm có dấu chìm';
COMMENT ON COLUMN media."checksum" IS 'Mã kiểm tra tệp bị sửa';
COMMENT ON COLUMN media."taken_at" IS 'Ngày chụp';
COMMENT ON COLUMN media."delete_after" IS 'Ngày hệ thống tự xóa';
COMMENT ON TABLE media_link IS 'Ảnh thuộc hồ sơ nào';
COMMENT ON COLUMN media_link."id" IS 'Mã';
COMMENT ON COLUMN media_link."media_id" IS 'Tệp';
COMMENT ON COLUMN media_link."partner_id" IS 'Ảnh đại diện, video giới thiệu';
COMMENT ON COLUMN media_link."vehicle_id" IS 'Ảnh xe';
COMMENT ON COLUMN media_link."room_type_id" IS 'Ảnh loại phòng';
COMMENT ON COLUMN media_link."dish_id" IS 'Ảnh món';
COMMENT ON COLUMN media_link."place_id" IS 'Ảnh điểm dừng';
COMMENT ON COLUMN media_link."review_id" IS 'Ảnh trong đánh giá';
COMMENT ON COLUMN media_link."complaint_id" IS 'Ảnh minh chứng khiếu nại';
COMMENT ON COLUMN media_link."sort" IS 'Thứ tự hiện';
COMMENT ON TABLE trip IS 'Chuyến đi';
COMMENT ON COLUMN trip."id" IS 'Mã chuyến';
COMMENT ON COLUMN trip."customer_id" IS 'Khách lập chuyến';
COMMENT ON COLUMN trip."name" IS 'Tên chuyến';
COMMENT ON COLUMN trip."start_date" IS 'Trống khi khách mới chọn tháng';
COMMENT ON COLUMN trip."days" IS 'Số ngày, từ 1';
COMMENT ON COLUMN trip."people" IS 'Số người, để tính số xế và số phòng';
COMMENT ON COLUMN trip."pickup" IS 'Nơi đón';
COMMENT ON COLUMN trip."dropoff" IS 'Nơi trả';
COMMENT ON COLUMN trip."transport" IS 'Đi cùng xế, ô tô, tự lo';
COMMENT ON COLUMN trip."pace" IS 'Thong thả hoặc đi nhiều';
COMMENT ON COLUMN trip."preferences" IS 'Sở thích, hạn chế';
COMMENT ON COLUMN trip."source" IS 'Lộ trình gốc từ đâu';
COMMENT ON COLUMN trip."status" IS 'Tình trạng chung';
COMMENT ON COLUMN trip."created_at" IS 'Lúc tạo';
COMMENT ON TABLE trip_member IS 'Thành viên nhóm';
COMMENT ON COLUMN trip_member."id" IS 'Mã';
COMMENT ON COLUMN trip_member."trip_id" IS 'Chuyến';
COMMENT ON COLUMN trip_member."account_id" IS 'Trống khi chưa mở link mời';
COMMENT ON COLUMN trip_member."name" IS 'Tên';
COMMENT ON COLUMN trip_member."invite_hash" IS 'Link mời, dạng băm';
COMMENT ON COLUMN trip_member."joined_at" IS 'Lúc tham gia';
COMMENT ON TABLE trip_stop IS 'Điểm dừng theo ngày';
COMMENT ON COLUMN trip_stop."id" IS 'Mã';
COMMENT ON COLUMN trip_stop."trip_id" IS 'Chuyến';
COMMENT ON COLUMN trip_stop."day_no" IS 'Ngày thứ mấy';
COMMENT ON COLUMN trip_stop."seq" IS 'Thứ tự trong ngày';
COMMENT ON COLUMN trip_stop."place_id" IS 'Địa điểm đã kiểm tra';
COMMENT ON COLUMN trip_stop."eatery_id" IS 'Hoặc quán ăn';
COMMENT ON COLUMN trip_stop."custom_name" IS 'Hoặc điểm khách tự thêm';
COMMENT ON COLUMN trip_stop."km" IS 'Số km từ điểm trước, lấy từ bản đồ';
COMMENT ON COLUMN trip_stop."ride_minutes" IS 'Thời gian chạy, lấy từ bản đồ';
COMMENT ON COLUMN trip_stop."stay_minutes" IS 'Dừng bao lâu; ban đầu lấy theo gợi ý của điểm';
COMMENT ON COLUMN trip_stop."depart_time" IS 'Giờ xuất phát, chỉ ghi ở điểm đầu mỗi ngày; giờ tới từng điểm tính ra, không lưu';
COMMENT ON TABLE own_stay IS 'Chỗ ở khách tự lo';
COMMENT ON COLUMN own_stay."trip_id" IS 'Chuyến';
COMMENT ON COLUMN own_stay."night" IS 'Đêm nào';
COMMENT ON COLUMN own_stay."name" IS 'Tên nơi ở, để văn phòng biết khi cần hỗ trợ';
COMMENT ON COLUMN own_stay."address" IS 'Địa chỉ';
COMMENT ON TABLE trip_share IS 'Link chỉ xem cho người thân';
COMMENT ON COLUMN trip_share."id" IS 'Mã';
COMMENT ON COLUMN trip_share."trip_id" IS 'Chuyến';
COMMENT ON COLUMN trip_share."token_hash" IS 'Link dạng băm';
COMMENT ON COLUMN trip_share."show_live" IS 'Có cho xem vị trí trực tiếp không';
COMMENT ON COLUMN trip_share."expires_at" IS 'Tự hết hạn sau chuyến';
COMMENT ON COLUMN trip_share."revoked_at" IS 'Khách tắt link';
COMMENT ON TABLE trip_card IS 'Thẻ chuyến đi';
COMMENT ON COLUMN trip_card."id" IS 'Mã thẻ';
COMMENT ON COLUMN trip_card."code" IS 'Mã ngắn để đọc qua điện thoại';
COMMENT ON COLUMN trip_card."trip_id" IS 'Chuyến. Nhóm 4 người đi xe máy có 4 thẻ';
COMMENT ON COLUMN trip_card."member_id" IS 'Ai ngồi xe này';
COMMENT ON COLUMN trip_card."rider_id" IS 'Xế xe máy';
COMMENT ON COLUMN trip_card."vehicle_id" IS 'Hoặc ô tô';
COMMENT ON COLUMN trip_card."driver_id" IS 'Tài xế ô tô, gán sau được';
COMMENT ON COLUMN trip_card."start_date" IS 'Ngày đi';
COMMENT ON COLUMN trip_card."days" IS 'Số ngày';
COMMENT ON COLUMN trip_card."pickup_time" IS 'Giờ đón; ngày đón là start_date';
COMMENT ON COLUMN trip_card."pickup" IS 'Điểm đón';
COMMENT ON COLUMN trip_card."dropoff" IS 'Điểm trả';
COMMENT ON COLUMN trip_card."route_snapshot" IS 'Bản chụp lộ trình lúc gửi, chỉ đọc nguyên khối để đối chiếu';
COMMENT ON COLUMN trip_card."price_id" IS 'Dòng giá đã chọn; dòng này bị khóa nên giá khách đồng ý không bao giờ đổi';
COMMENT ON COLUMN trip_card."surcharge" IS 'Phụ phí đã biết trước, chép lúc gửi vì phụ phí của đối tác đổi được';
COMMENT ON COLUMN trip_card."payment_mode" IS 'Cách trả tiền, chép lúc gửi';
COMMENT ON COLUMN trip_card."policy_id" IS 'Điều kiện hủy đã đồng ý';
COMMENT ON COLUMN trip_card."agreed_at" IS 'Lúc khách đồng ý';
COMMENT ON COLUMN trip_card."status" IS 'Trạng thái, xem mục 9.2';
COMMENT ON COLUMN trip_card."status_reason" IS 'Lý do từ chối, hủy hoặc dừng';
COMMENT ON COLUMN trip_card."reply_due_at" IS 'Hạn trả lời theo BR-07; “Nhận ngay” thì bằng lúc gửi';
COMMENT ON COLUMN trip_card."instant" IS 'Xác nhận ngay, không chờ đối tác bấm; chép lúc gửi';
COMMENT ON COLUMN trip_card."reminded_at" IS 'Lúc đã nhắc đối tác, để không nhắc hai lần';
COMMENT ON COLUMN trip_card."confirmed_at" IS 'Lúc hai bên chốt';
COMMENT ON COLUMN trip_card."request_key" IS 'Chống bấm hai lần tạo hai thẻ';
COMMENT ON COLUMN trip_card."platform_fee" IS 'Chừa cho giai đoạn 2';
COMMENT ON TABLE room_hold IS 'Phiếu giữ phòng';
COMMENT ON COLUMN room_hold."id" IS 'Mã phiếu';
COMMENT ON COLUMN room_hold."code" IS 'Mã ngắn';
COMMENT ON COLUMN room_hold."trip_id" IS 'Chuyến';
COMMENT ON COLUMN room_hold."room_type_id" IS 'Loại phòng';
COMMENT ON COLUMN room_hold."checkin" IS 'Ngày nhận';
COMMENT ON COLUMN room_hold."nights" IS 'Số đêm liền ở cùng nơi';
COMMENT ON COLUMN room_hold."units" IS 'Số phòng hoặc giường';
COMMENT ON COLUMN room_hold."guests" IS 'Số người';
COMMENT ON COLUMN room_hold."price_id" IS 'Dòng giá đã chọn; dòng này bị khóa nên giá khách đồng ý không bao giờ đổi';
COMMENT ON COLUMN room_hold."payment_mode" IS 'Cách trả tiền, chép lúc gửi';
COMMENT ON COLUMN room_hold."policy_id" IS 'Điều kiện hủy đã đồng ý';
COMMENT ON COLUMN room_hold."agreed_at" IS 'Lúc khách đồng ý';
COMMENT ON COLUMN room_hold."arrival_estimate" IS 'Giờ dự kiến tới';
COMMENT ON COLUMN room_hold."status" IS 'Trạng thái, xem mục 9.3';
COMMENT ON COLUMN room_hold."status_reason" IS 'Lý do từ chối, hủy, hết phòng';
COMMENT ON COLUMN room_hold."reply_due_at" IS 'Hạn trả lời theo BR-07; “Nhận ngay” thì bằng lúc gửi';
COMMENT ON COLUMN room_hold."instant" IS 'Xác nhận ngay, không chờ đối tác bấm; chép lúc gửi';
COMMENT ON COLUMN room_hold."reminded_at" IS 'Lúc đã nhắc đối tác, để không nhắc hai lần';
COMMENT ON COLUMN room_hold."arrived_at" IS 'Lúc khách tới';
COMMENT ON COLUMN room_hold."checked_out_at" IS 'Lúc trả phòng';
COMMENT ON COLUMN room_hold."request_key" IS 'Chống bấm hai lần';
COMMENT ON COLUMN room_hold."platform_fee" IS 'Chừa cho giai đoạn 2';
COMMENT ON TABLE change_request IS 'Đề nghị sửa thẻ, phiếu';
COMMENT ON COLUMN change_request."id" IS 'Mã';
COMMENT ON COLUMN change_request."card_id" IS 'Thẻ';
COMMENT ON COLUMN change_request."hold_id" IS 'Hoặc phiếu';
COMMENT ON COLUMN change_request."proposed_by" IS 'Ai đề nghị';
COMMENT ON COLUMN change_request."before" IS 'Trước khi sửa';
COMMENT ON COLUMN change_request."after" IS 'Sau khi sửa';
COMMENT ON COLUMN change_request."status" IS 'Bên kia trả lời';
COMMENT ON COLUMN change_request."expires_at" IS 'Hạn trả lời; đang giữ tạm thì 2 giờ';
COMMENT ON COLUMN change_request."answered_at" IS 'Lúc trả lời';
COMMENT ON TABLE reconfirm IS 'Hỏi lại trước ngày đi';
COMMENT ON COLUMN reconfirm."id" IS 'Mã';
COMMENT ON COLUMN reconfirm."card_id" IS 'Thẻ';
COMMENT ON COLUMN reconfirm."hold_id" IS 'Hoặc phiếu';
COMMENT ON COLUMN reconfirm."side" IS 'Hỏi đối tác, hoặc hỏi khách khi không có cọc chuyển khoản';
COMMENT ON COLUMN reconfirm."round" IS 'Trước 3 ngày, 18:00 hôm trước';
COMMENT ON COLUMN reconfirm."asked_at" IS 'Lúc hỏi';
COMMENT ON COLUMN reconfirm."answer" IS 'Đối tác: còn chạy, còn phòng không. Khách: vẫn đi không';
COMMENT ON COLUMN reconfirm."answered_at" IS 'Lúc trả lời';
COMMENT ON COLUMN reconfirm."called_by" IS 'Ai gọi khi quá 20:00';
COMMENT ON TABLE trip_event IS 'Mốc trong chuyến';
COMMENT ON COLUMN trip_event."id" IS 'Mã, tạo trên máy để gửi bù không trùng';
COMMENT ON COLUMN trip_event."card_id" IS 'Thẻ';
COMMENT ON COLUMN trip_event."kind" IS 'Kiểm tra xe, bắt đầu, tới điểm, nghỉ, báo sai xe, khách muốn dừng, kết thúc';
COMMENT ON COLUMN trip_event."by_account" IS 'Ai bấm';
COMMENT ON COLUMN trip_event."data" IS 'Chi tiết, ví dụ phanh, đèn, mũ, rượu bia';
COMMENT ON COLUMN trip_event."happened_at" IS 'Giờ thật trên máy';
COMMENT ON COLUMN trip_event."received_at" IS 'Giờ máy chủ nhận, sau khi có sóng';
COMMENT ON TABLE extra_charge IS 'Khoản phát sinh khách đã đồng ý';
COMMENT ON COLUMN extra_charge."id" IS 'Mã';
COMMENT ON COLUMN extra_charge."card_id" IS 'Thẻ';
COMMENT ON COLUMN extra_charge."hold_id" IS 'Hoặc phiếu';
COMMENT ON COLUMN extra_charge."description" IS 'Thêm ngày, bữa tối, giặt đồ';
COMMENT ON COLUMN extra_charge."amount" IS 'Số đồng nguyên';
COMMENT ON COLUMN extra_charge."status" IS 'Khách đồng ý rồi mới tính';
COMMENT ON COLUMN extra_charge."answered_at" IS 'Lúc khách trả lời';
COMMENT ON TABLE deposit IS 'Tiền cọc';
COMMENT ON COLUMN deposit."id" IS 'Mã';
COMMENT ON COLUMN deposit."card_id" IS 'Thẻ';
COMMENT ON COLUMN deposit."hold_id" IS 'Hoặc phiếu';
COMMENT ON COLUMN deposit."amount" IS 'Tối đa 30% tổng tiền';
COMMENT ON COLUMN deposit."method" IS 'Chuyển khoản trước, hoặc tiền mặt khi gặp';
COMMENT ON COLUMN deposit."transfer_note" IS 'Nội dung chuyển khoản';
COMMENT ON COLUMN deposit."payout_id" IS 'Tài khoản đã kiểm tra. Dòng tài khoản bị khóa nên đổi sau vẫn đối chiếu được';
COMMENT ON COLUMN deposit."partner_amount" IS 'Tiền mặt: số đối tác bấm đã nhận';
COMMENT ON COLUMN deposit."guest_amount" IS 'Tiền mặt: số khách bấm đã đưa';
COMMENT ON COLUMN deposit."status" IS 'Trạng thái, xem mục 9.4';
COMMENT ON COLUMN deposit."due_at" IS 'Chuyển khoản: 24 giờ, nhóm tối đa 48 giờ. Tiền mặt: giờ gặp';
COMMENT ON COLUMN deposit."received_at" IS 'Đối tác xác nhận lúc nào';
COMMENT ON COLUMN deposit."refund_amount" IS 'Số phải hoàn';
COMMENT ON COLUMN deposit."refund_due_at" IS 'Hạn hoàn, trong ngày';
COMMENT ON COLUMN deposit."refund_confirmed_at" IS 'Khách bấm đã nhận lại cọc';
COMMENT ON COLUMN deposit."check_result" IS 'Kết luận của văn phòng';
COMMENT ON COLUMN deposit."checked_by" IS 'Ai kết luận';
COMMENT ON TABLE deposit_proof IS 'Ảnh giao dịch';
COMMENT ON COLUMN deposit_proof."id" IS 'Mã';
COMMENT ON COLUMN deposit_proof."deposit_id" IS 'Khoản cọc';
COMMENT ON COLUMN deposit_proof."kind" IS 'Chuyển cọc hay hoàn cọc';
COMMENT ON COLUMN deposit_proof."media_id" IS 'Ảnh trong kho mã hóa';
COMMENT ON COLUMN deposit_proof."bank_reference" IS 'Mã giao dịch, mã hóa';
COMMENT ON COLUMN deposit_proof."sent_by" IS 'Ai gửi';
COMMENT ON COLUMN deposit_proof."sent_at" IS 'Lúc gửi';
COMMENT ON TABLE final_payment IS 'Trả phần còn lại';
COMMENT ON COLUMN final_payment."id" IS 'Mã';
COMMENT ON COLUMN final_payment."card_id" IS 'Thẻ';
COMMENT ON COLUMN final_payment."hold_id" IS 'Hoặc phiếu';
COMMENT ON COLUMN final_payment."amount_due" IS 'Tổng tiền, cộng phát sinh, trừ cọc';
COMMENT ON COLUMN final_payment."days_run" IS 'Số ngày đã chạy, khi dừng sớm';
COMMENT ON COLUMN final_payment."method" IS 'Tiền mặt hoặc chuyển khoản';
COMMENT ON COLUMN final_payment."partner_amount" IS 'Số đối tác bấm đã nhận';
COMMENT ON COLUMN final_payment."partner_at" IS 'Lúc đối tác bấm';
COMMENT ON COLUMN final_payment."guest_amount" IS 'Số khách bấm đã trả';
COMMENT ON COLUMN final_payment."guest_at" IS 'Lúc khách bấm';
COMMENT ON COLUMN final_payment."status" IS 'Hai số khác nhau thì văn phòng nhận việc';
COMMENT ON COLUMN final_payment."resolved_by" IS 'Ai xử lý';
COMMENT ON TABLE location_point IS 'Vị trí trong chuyến';
COMMENT ON COLUMN location_point."id" IS 'Số thứ tự, chia bảng theo tháng để xóa nhanh';
COMMENT ON COLUMN location_point."card_id" IS 'Thẻ đang chạy';
COMMENT ON COLUMN location_point."source" IS 'Máy của xế; máy khách chỉ khi khách đồng ý';
COMMENT ON COLUMN location_point."location" IS 'Tọa độ, mã hóa ổ lưu';
COMMENT ON COLUMN location_point."accuracy_m" IS 'Độ chính xác';
COMMENT ON COLUMN location_point."captured_at" IS 'Giờ thật';
COMMENT ON COLUMN location_point."received_at" IS 'Giờ máy chủ nhận';
COMMENT ON TABLE conversation IS 'Cuộc trò chuyện';
COMMENT ON COLUMN conversation."id" IS 'Mã';
COMMENT ON COLUMN conversation."customer_id" IS 'Khách';
COMMENT ON COLUMN conversation."partner_id" IS 'Đối tác';
COMMENT ON COLUMN conversation."trip_id" IS 'Chuyến đang hỏi';
COMMENT ON COLUMN conversation."blocked_by" IS 'Ai chặn';
COMMENT ON COLUMN conversation."created_at" IS 'Lúc mở';
COMMENT ON TABLE message IS 'Tin nhắn';
COMMENT ON COLUMN message."id" IS 'Mã, tạo trên máy để gửi bù không trùng';
COMMENT ON COLUMN message."conversation_id" IS 'Cuộc trò chuyện';
COMMENT ON COLUMN message."sender_id" IS 'Người gửi';
COMMENT ON COLUMN message."kind" IS 'Chữ, thoại, câu mẫu, tin hệ thống';
COMMENT ON COLUMN message."body" IS 'Bản gốc';
COMMENT ON COLUMN message."language" IS 'Ngôn ngữ gốc';
COMMENT ON COLUMN message."media_id" IS 'Tệp thoại hoặc ảnh';
COMMENT ON COLUMN message."has_account_number" IS 'Có số tài khoản thì cảnh báo khách';
COMMENT ON COLUMN message."has_phone_or_link" IS 'Che khi chưa xác nhận, quy tắc này chờ phỏng vấn';
COMMENT ON COLUMN message."sent_at" IS 'Lúc gửi';
COMMENT ON COLUMN message."read_at" IS 'Lúc đọc';
COMMENT ON TABLE message_translation IS 'Bản dịch tin nhắn';
COMMENT ON COLUMN message_translation."message_id" IS 'Tin gốc';
COMMENT ON COLUMN message_translation."language" IS 'Dịch sang';
COMMENT ON COLUMN message_translation."body" IS 'Bản dịch';
COMMENT ON COLUMN message_translation."number_mismatch" IS 'Số tiền, ngày lệch bản gốc thì hiện cảnh báo';
COMMENT ON TABLE ai_usage IS 'Lượt dùng AI';
COMMENT ON COLUMN ai_usage."id" IS 'Mã';
COMMENT ON COLUMN ai_usage."account_id" IS 'Ai dùng';
COMMENT ON COLUMN ai_usage."purpose" IS 'Gợi ý lộ trình, dịch, trả lời';
COMMENT ON COLUMN ai_usage."cost_vnd" IS 'Chi phí, để chặn vượt hạn mức';
COMMENT ON COLUMN ai_usage."reported_wrong" IS 'Khách báo sai';
COMMENT ON COLUMN ai_usage."created_at" IS 'Lúc dùng. Không lưu giấy tờ, vị trí vào đây';
COMMENT ON TABLE review IS 'Đánh giá';
COMMENT ON COLUMN review."id" IS 'Mã';
COMMENT ON COLUMN review."card_id" IS 'Đánh giá xế, ô tô';
COMMENT ON COLUMN review."hold_id" IS 'Hoặc chỗ ở';
COMMENT ON COLUMN review."trip_id" IS 'Với quán: chuyến đã đi qua';
COMMENT ON COLUMN review."eatery_id" IS 'Quán được đánh giá';
COMMENT ON COLUMN review."body" IS 'Lời đánh giá, kèm bản dịch khi hiện';
COMMENT ON COLUMN review."language" IS 'Ngôn ngữ gốc';
COMMENT ON COLUMN review."reply" IS 'Đối tác trả lời công khai một lần';
COMMENT ON COLUMN review."replied_at" IS 'Lúc trả lời';
COMMENT ON COLUMN review."status" IS 'Đang hiện, bị báo cáo, đã gỡ';
COMMENT ON COLUMN review."removed_reason" IS 'Bắt buộc khi gỡ';
COMMENT ON COLUMN review."created_at" IS 'Lúc gửi, trong 14 ngày sau chuyến';
COMMENT ON TABLE review_score IS 'Điểm từng mục của đánh giá';
COMMENT ON COLUMN review_score."review_id" IS 'Đánh giá';
COMMENT ON COLUMN review_score."criterion" IS 'Xế: lái an toàn, đúng giờ, thái độ, xe đúng mô tả. Chỗ ở: sạch, đúng ảnh, thái độ, đúng giá';
COMMENT ON COLUMN review_score."score" IS 'Từ 1 tới 5';
COMMENT ON TABLE guest_note IS 'Đối tác nhận xét khách, nội bộ';
COMMENT ON COLUMN guest_note."id" IS 'Mã';
COMMENT ON COLUMN guest_note."card_id" IS 'Thẻ';
COMMENT ON COLUMN guest_note."hold_id" IS 'Hoặc phiếu';
COMMENT ON COLUMN guest_note."author_id" IS 'Ai viết';
COMMENT ON COLUMN guest_note."score" IS 'Điểm';
COMMENT ON COLUMN guest_note."note" IS 'Chỉ văn phòng xem';
COMMENT ON TABLE content_report IS 'Báo cáo tin nhắn, đánh giá';
COMMENT ON COLUMN content_report."id" IS 'Mã';
COMMENT ON COLUMN content_report."reporter_id" IS 'Ai báo cáo';
COMMENT ON COLUMN content_report."message_id" IS 'Tin nhắn';
COMMENT ON COLUMN content_report."review_id" IS 'Hoặc đánh giá';
COMMENT ON COLUMN content_report."reason" IS 'Lý do';
COMMENT ON COLUMN content_report."status" IS 'Giữ hoặc gỡ, hạn 2 ngày làm việc';
COMMENT ON COLUMN content_report."handled_by" IS 'Ai xử lý';
COMMENT ON TABLE complaint IS 'Khiếu nại';
COMMENT ON COLUMN complaint."id" IS 'Mã';
COMMENT ON COLUMN complaint."code" IS 'Mã hồ sơ khách theo dõi';
COMMENT ON COLUMN complaint."type" IS 'Loại vấn đề';
COMMENT ON COLUMN complaint."opened_by" IS 'Người gửi';
COMMENT ON COLUMN complaint."card_id" IS 'Thẻ';
COMMENT ON COLUMN complaint."hold_id" IS 'Phiếu';
COMMENT ON COLUMN complaint."trip_id" IS 'Với quán ăn: chuyến';
COMMENT ON COLUMN complaint."eatery_id" IS 'Với quán ăn: quán nào';
COMMENT ON COLUMN complaint."status" IS 'Tiếp nhận, nghe hai bên, kết luận, đang xem lại, đóng';
COMMENT ON COLUMN complaint."due_at" IS '3 ngày làm việc';
COMMENT ON COLUMN complaint."handler_id" IS 'Người kết luận';
COMMENT ON COLUMN complaint."conclusion" IS 'Kết luận kèm lý do';
COMMENT ON COLUMN complaint."refund_amount" IS 'Cọc phải hoàn';
COMMENT ON COLUMN complaint."difference_amount" IS 'Phần chênh phải trả';
COMMENT ON COLUMN complaint."concluded_at" IS 'Lúc kết luận';
COMMENT ON COLUMN complaint."appealed_at" IS 'Khiếu nại lại trong 7 ngày';
COMMENT ON COLUMN complaint."reviewer_id" IS 'Người xem lại';
COMMENT ON TABLE complaint_statement IS 'Ý kiến từng bên';
COMMENT ON COLUMN complaint_statement."id" IS 'Mã';
COMMENT ON COLUMN complaint_statement."complaint_id" IS 'Hồ sơ';
COMMENT ON COLUMN complaint_statement."account_id" IS 'Ai trình bày';
COMMENT ON COLUMN complaint_statement."body" IS 'Nội dung; trống khi không liên lạc được';
COMMENT ON COLUMN complaint_statement."contact_attempts" IS 'Số lần liên hệ, sau 2 lần thì làm tiếp';
COMMENT ON COLUMN complaint_statement."at" IS 'Lúc nào';
COMMENT ON TABLE violation IS 'Vi phạm của đối tác';
COMMENT ON COLUMN violation."id" IS 'Mã';
COMMENT ON COLUMN violation."partner_id" IS 'Đối tác, khi lỗi không qua khiếu nại';
COMMENT ON COLUMN violation."complaint_id" IS 'Hoặc vụ khiếu nại; từ vụ đã biết đối tác';
COMMENT ON COLUMN violation."kind" IS 'Loại lỗi';
COMMENT ON COLUMN violation."occurrence" IS 'Lần thứ mấy trong 12 tháng gần nhất, hệ thống đếm lúc áp dụng và giữ làm căn cứ';
COMMENT ON COLUMN violation."action" IS 'Mức xử lý';
COMMENT ON COLUMN violation."override_reason" IS 'Lý do khi chọn khác mức gợi ý';
COMMENT ON COLUMN violation."decided_by" IS 'Ai áp dụng';
COMMENT ON COLUMN violation."approved_by" IS 'Chủ dự án, khi ngừng hợp tác';
COMMENT ON COLUMN violation."decided_at" IS 'Lúc nào';
COMMENT ON TABLE absence_report IS 'Báo ốm, hỏng xe và bằng chứng';
COMMENT ON COLUMN absence_report."id" IS 'Mã';
COMMENT ON COLUMN absence_report."card_id" IS 'Thẻ bị ảnh hưởng';
COMMENT ON COLUMN absence_report."hold_id" IS 'Hoặc phiếu';
COMMENT ON COLUMN absence_report."kind" IS 'Ốm, hỏng xe, mất điện hoặc ngập';
COMMENT ON COLUMN absence_report."first_media_id" IS 'Ảnh, video lúc báo';
COMMENT ON COLUMN absence_report."called_at" IS 'Lúc gọi video với văn phòng, trong 30 phút';
COMMENT ON COLUMN absence_report."proof_media_id" IS 'Hóa đơn sửa hoặc giấy khám';
COMMENT ON COLUMN absence_report."proof_due_at" IS 'Hạn gửi bằng chứng, 3 ngày';
COMMENT ON COLUMN absence_report."locked_until" IS 'Khóa lịch tới ngày nào; hỏng xe thì trống tới khi gửi ảnh đã sửa';
COMMENT ON COLUMN absence_report."status" IS 'Chờ, chấp nhận, không chấp nhận';
COMMENT ON COLUMN absence_report."reason" IS 'Bắt buộc khi không chấp nhận';
COMMENT ON COLUMN absence_report."decided_by" IS 'Người kết luận';
COMMENT ON COLUMN absence_report."decided_at" IS 'Lúc kết luận';
COMMENT ON TABLE advance IS 'Khoản ứng trả cho khách';
COMMENT ON COLUMN advance."id" IS 'Mã';
COMMENT ON COLUMN advance."complaint_id" IS 'Mỗi vụ một khoản';
COMMENT ON COLUMN advance."debt" IS 'Đối tác nợ khách bao nhiêu';
COMMENT ON COLUMN advance."amount" IS 'Nền tảng ứng, tối đa 500.000đ';
COMMENT ON COLUMN advance."status" IS 'Tình trạng';
COMMENT ON COLUMN advance."proposed_by" IS 'Văn phòng đề xuất';
COMMENT ON COLUMN advance."approved_by" IS 'Chủ dự án duyệt';
COMMENT ON COLUMN advance."receipt_id" IS 'Chứng từ chuyển tiền';
COMMENT ON COLUMN advance."recovered_amount" IS 'Đã đòi lại';
COMMENT ON COLUMN advance."created_at" IS 'Lúc đề xuất';
COMMENT ON TABLE incident IS 'Sự cố, SOS';
COMMENT ON COLUMN incident."id" IS 'Mã';
COMMENT ON COLUMN incident."code" IS 'Mã hồ sơ';
COMMENT ON COLUMN incident."card_id" IS 'Chuyến liên quan, có thể trống';
COMMENT ON COLUMN incident."province_id" IS 'Tỉnh nơi xảy ra, có thể khác tỉnh của xế';
COMMENT ON COLUMN incident."opened_by" IS 'Ai bấm; trống là hệ thống tự mở';
COMMENT ON COLUMN incident."source" IS 'Mở từ đâu';
COMMENT ON COLUMN incident."level" IS 'Mức';
COMMENT ON COLUMN incident."status" IS 'Tình trạng';
COMMENT ON COLUMN incident."location" IS 'Vị trí gửi về';
COMMENT ON COLUMN incident."located_at" IS 'Giờ của vị trí; cũ hơn 10 phút ghi rõ “Vị trí cũ”';
COMMENT ON COLUMN incident."taken_by" IS 'Ai nhận';
COMMENT ON COLUMN incident."taken_at" IS 'Lúc nhận';
COMMENT ON COLUMN incident."closed_reason" IS 'Bắt buộc khi đóng';
COMMENT ON COLUMN incident."legal_hold" IS 'Bật thì chat, vị trí liên quan không bị xóa';
COMMENT ON COLUMN incident."created_at" IS 'Lúc mở';
COMMENT ON TABLE incident_alert IS 'Báo động tới từng người trực';
COMMENT ON COLUMN incident_alert."id" IS 'Mã';
COMMENT ON COLUMN incident_alert."incident_id" IS 'Sự cố';
COMMENT ON COLUMN incident_alert."account_id" IS 'Báo cho ai';
COMMENT ON COLUMN incident_alert."tier" IS 'Trực chính; sau 2 phút dự phòng; sau 5 phút chủ dự án';
COMMENT ON COLUMN incident_alert."channel" IS 'Cách báo';
COMMENT ON COLUMN incident_alert."sent_at" IS 'Lúc báo';
COMMENT ON COLUMN incident_alert."answered_at" IS 'Lúc bấm đã nhận';
COMMENT ON TABLE incident_step IS 'Việc đã làm trong sự cố';
COMMENT ON COLUMN incident_step."id" IS 'Mã';
COMMENT ON COLUMN incident_step."incident_id" IS 'Sự cố';
COMMENT ON COLUMN incident_step."account_id" IS 'Ai làm';
COMMENT ON COLUMN incident_step."kind" IS 'Cuộc gọi, quyết định, ghi chú, biên bản, báo cáo';
COMMENT ON COLUMN incident_step."body" IS 'Nội dung';
COMMENT ON COLUMN incident_step."at" IS 'Lúc nào';
COMMENT ON TABLE task IS 'Việc cần làm của văn phòng';
COMMENT ON COLUMN task."id" IS 'Mã';
COMMENT ON COLUMN task."province_id" IS 'Văn phòng tỉnh nào nhận việc';
COMMENT ON COLUMN task."kind" IS 'Loại việc, 7 mức gấp ở màn hình V1';
COMMENT ON COLUMN task."priority" IS '1 là gấp nhất';
COMMENT ON COLUMN task."entity" IS 'Hồ sơ liên quan thuộc bảng nào';
COMMENT ON COLUMN task."entity_id" IS 'Mã hồ sơ';
COMMENT ON COLUMN task."assignee_id" IS 'Ai đã nhận';
COMMENT ON COLUMN task."status" IS 'Tình trạng';
COMMENT ON COLUMN task."due_at" IS 'Hạn; quá hạn thì báo chủ dự án';
COMMENT ON COLUMN task."handover_note" IS 'Ghi chú bàn giao ca';
COMMENT ON TABLE notification IS 'Thông báo đã gửi';
COMMENT ON COLUMN notification."id" IS 'Mã';
COMMENT ON COLUMN notification."account_id" IS 'Gửi cho ai';
COMMENT ON COLUMN notification."kind" IS 'Loại';
COMMENT ON COLUMN notification."channel" IS 'Kênh';
COMMENT ON COLUMN notification."content" IS 'Nội dung, không chứa số tài khoản, vị trí';
COMMENT ON COLUMN notification."sent_at" IS 'Lúc gửi';
COMMENT ON COLUMN notification."delivered_at" IS 'Lúc tới máy';
COMMENT ON COLUMN notification."read_at" IS 'Chưa đọc sau 2 giờ thì gửi SMS';
COMMENT ON TABLE notification_setting IS 'Bật, tắt thông báo';
COMMENT ON COLUMN notification_setting."account_id" IS 'Của ai';
COMMENT ON COLUMN notification_setting."kind" IS 'Loại; loại bắt buộc như SOS, cọc thì không tắt được';
COMMENT ON COLUMN notification_setting."enabled" IS 'Bật hay tắt';
COMMENT ON TABLE province IS 'Tỉnh';
COMMENT ON COLUMN province."id" IS 'Mã';
COMMENT ON COLUMN province."code" IS 'Mã ngắn';
COMMENT ON COLUMN province."name" IS 'Tên';
COMMENT ON COLUMN province."status" IS 'Sắp ra mắt, thử nghiệm, mở, tạm dừng';
COMMENT ON COLUMN province."cover_media_id" IS 'Ảnh bìa của tỉnh; hiện khi không có banner nào';
COMMENT ON TABLE province_text IS 'Giới thiệu tỉnh theo ngôn ngữ';
COMMENT ON COLUMN province_text."province_id" IS 'Tỉnh';
COMMENT ON COLUMN province_text."language" IS 'Ngôn ngữ';
COMMENT ON COLUMN province_text."intro" IS 'Giới thiệu';
COMMENT ON COLUMN province_text."season_note" IS 'Mùa nên đi';
COMMENT ON COLUMN province_text."safety_note" IS 'Lưu ý an toàn';
COMMENT ON TABLE province_rule IS 'Bộ quy tắc của tỉnh, giữ mọi lần đổi';
COMMENT ON COLUMN province_rule."id" IS 'Mỗi lần đổi là một dòng mới';
COMMENT ON COLUMN province_rule."province_id" IS 'Tỉnh';
COMMENT ON COLUMN province_rule."max_deposit_percent" IS 'Mức cọc tối đa, 30%';
COMMENT ON COLUMN province_rule."deposit_hours" IS 'Hạn chuyển cọc, 24 giờ';
COMMENT ON COLUMN province_rule."group_deposit_hours" IS 'Hạn cọc của nhóm, tối đa 48 giờ';
COMMENT ON COLUMN province_rule."rider_reply_minutes" IS 'Hạn xế trả lời, 240 phút';
COMMENT ON COLUMN province_rule."lodging_reply_minutes" IS 'Hạn chủ nhà trả lời, 120 phút';
COMMENT ON COLUMN province_rule."rider_urgent_hours" IS 'Chuyến đi trong bao nhiêu giờ tới thì tính là gấp, 48 giờ';
COMMENT ON COLUMN province_rule."rider_urgent_minutes" IS 'Hạn xế trả lời chuyến gấp, 60 phút';
COMMENT ON COLUMN province_rule."lodging_today_minutes" IS 'Hạn chủ nhà trả lời khi khách đến ở ngay hôm đó, 30 phút';
COMMENT ON COLUMN province_rule."quiet_from" IS 'Giờ bắt đầu ngừng tính hạn trả lời, 22:00';
COMMENT ON COLUMN province_rule."quiet_until" IS 'Giờ tính tiếp hạn trả lời, 6:00';
COMMENT ON COLUMN province_rule."rider_cancel_hours" IS 'Hủy xế trước mốc này thì hoàn đủ cọc, 48 giờ';
COMMENT ON COLUMN province_rule."lodging_cancel_days" IS 'Hủy phòng trước mốc này thì hoàn đủ cọc, 3 ngày';
COMMENT ON COLUMN province_rule."max_ride_hours" IS 'Số giờ chạy tối đa mỗi ngày, 8 giờ';
COMMENT ON COLUMN province_rule."peak_increase_percent" IS 'Mức tăng giá trần tối đa mùa cao điểm, 20%';
COMMENT ON COLUMN province_rule."effective_from" IS 'Chỉ áp dụng cho thẻ, phiếu gửi sau đó';
COMMENT ON COLUMN province_rule."approved_by" IS 'Chủ dự án duyệt';
COMMENT ON TABLE price_cap IS 'Giá trần của xế';
COMMENT ON COLUMN price_cap."id" IS 'Mã';
COMMENT ON COLUMN price_cap."province_id" IS 'Tỉnh';
COMMENT ON COLUMN price_cap."vehicle_type" IS 'Loại xe';
COMMENT ON COLUMN price_cap."season" IS 'Mùa';
COMMENT ON COLUMN price_cap."amount" IS 'Mỗi ngày, số đồng nguyên';
COMMENT ON COLUMN price_cap."valid_from" IS 'Áp dụng từ';
COMMENT ON COLUMN price_cap."approved_by" IS 'Chủ dự án duyệt';
COMMENT ON TABLE peak_season IS 'Mùa cao điểm';
COMMENT ON COLUMN peak_season."id" IS 'Mã';
COMMENT ON COLUMN peak_season."province_id" IS 'Tỉnh';
COMMENT ON COLUMN peak_season."name" IS 'Ví dụ mùa hoa tam giác mạch';
COMMENT ON COLUMN peak_season."starts_on" IS 'Từ ngày';
COMMENT ON COLUMN peak_season."ends_on" IS 'Tới ngày';
COMMENT ON TABLE required_document IS 'Giấy tờ phải nộp theo tỉnh';
COMMENT ON COLUMN required_document."province_id" IS 'Tỉnh';
COMMENT ON COLUMN required_document."partner_type" IS 'Loại đối tác';
COMMENT ON COLUMN required_document."document_type" IS 'Loại giấy';
COMMENT ON COLUMN required_document."mandatory" IS 'Thiếu thì không mở hoạt động được';
COMMENT ON TABLE document_issuer IS 'Cơ quan cấp giấy tờ ở từng tỉnh';
COMMENT ON COLUMN document_issuer."province_id" IS 'Tỉnh';
COMMENT ON COLUMN document_issuer."document_type" IS 'Loại giấy';
COMMENT ON COLUMN document_issuer."issued_by" IS 'Cơ quan cấp';
COMMENT ON TABLE place IS 'Điểm dừng đã kiểm tra';
COMMENT ON COLUMN place."id" IS 'Mã';
COMMENT ON COLUMN place."province_id" IS 'Tỉnh';
COMMENT ON COLUMN place."name" IS 'Tên gốc tiếng Việt';
COMMENT ON COLUMN place."kind" IS 'Loại';
COMMENT ON COLUMN place."location" IS 'Vị trí';
COMMENT ON COLUMN place."priority" IS 'Nên đi nhất, đáng ghé, nếu còn thời gian';
COMMENT ON COLUMN place."stay_minutes" IS 'Nên dừng bao lâu';
COMMENT ON COLUMN place."checked_by" IS 'AI chỉ dùng điểm đã có người kiểm tra';
COMMENT ON COLUMN place."checked_at" IS 'Ngày kiểm tra';
COMMENT ON COLUMN place."is_active" IS 'Tắt là ngừng dùng: ẩn với khách, không xóa để hồ sơ cũ còn chỗ nối';
COMMENT ON TABLE place_text IS 'Tên và mô tả điểm dừng theo ngôn ngữ';
COMMENT ON COLUMN place_text."place_id" IS 'Điểm dừng';
COMMENT ON COLUMN place_text."language" IS 'Ngôn ngữ';
COMMENT ON COLUMN place_text."name" IS 'Tên trong ngôn ngữ đó';
COMMENT ON COLUMN place_text."description" IS 'Mô tả';
COMMENT ON TABLE support_point IS 'Y tế, công an, sửa xe, xăng, ATM';
COMMENT ON COLUMN support_point."id" IS 'Mã';
COMMENT ON COLUMN support_point."province_id" IS 'Tỉnh';
COMMENT ON COLUMN support_point."name" IS 'Tên';
COMMENT ON COLUMN support_point."kind" IS 'Loại';
COMMENT ON COLUMN support_point."phone" IS 'Số điện thoại';
COMMENT ON COLUMN support_point."location" IS 'Vị trí';
COMMENT ON COLUMN support_point."open_hours" IS 'Giờ mở cửa';
COMMENT ON COLUMN support_point."night_emergency" IS 'Có cấp cứu đêm không';
COMMENT ON COLUMN support_point."last_called_at" IS 'Ngày gọi thử, quá 3 tháng thì tạo việc';
COMMENT ON COLUMN support_point."is_active" IS 'Tắt là ngừng dùng: ẩn với khách, không xóa để hồ sơ cũ còn chỗ nối';
COMMENT ON TABLE signal_gap IS 'Đoạn đường mất sóng';
COMMENT ON COLUMN signal_gap."id" IS 'Mã';
COMMENT ON COLUMN signal_gap."province_id" IS 'Tỉnh';
COMMENT ON COLUMN signal_gap."road" IS 'Đoạn đường';
COMMENT ON COLUMN signal_gap."area" IS 'Vùng trên bản đồ, để không báo động nhầm';
COMMENT ON TABLE road_alert IS 'Cảnh báo đường, thời tiết';
COMMENT ON COLUMN road_alert."id" IS 'Mã';
COMMENT ON COLUMN road_alert."province_id" IS 'Tỉnh';
COMMENT ON COLUMN road_alert."level" IS 'Thông tin, chú ý, dừng';
COMMENT ON COLUMN road_alert."road" IS 'Đoạn đường hoặc xã';
COMMENT ON COLUMN road_alert."area" IS 'Vùng, để tìm chuyến bị ảnh hưởng';
COMMENT ON COLUMN road_alert."body_vi" IS 'Nội dung tiếng Việt';
COMMENT ON COLUMN road_alert."body_en" IS 'Bản dịch';
COMMENT ON COLUMN road_alert."source" IS 'Nguồn, bắt buộc';
COMMENT ON COLUMN road_alert."starts_at" IS 'Từ lúc';
COMMENT ON COLUMN road_alert."expires_at" IS 'Hết hiệu lực, bắt buộc';
COMMENT ON COLUMN road_alert."status" IS 'Tình trạng';
COMMENT ON COLUMN road_alert."posted_by" IS 'Ai đăng';
COMMENT ON COLUMN road_alert."translation_checked_by" IS 'Ai đọc lại bản dịch';
COMMENT ON TABLE road_report IS 'Tin đường do xế, khách báo';
COMMENT ON COLUMN road_report."id" IS 'Mã';
COMMENT ON COLUMN road_report."reporter_id" IS 'Ai báo';
COMMENT ON COLUMN road_report."location" IS 'Vị trí';
COMMENT ON COLUMN road_report."kind" IS 'Loại sự cố';
COMMENT ON COLUMN road_report."media_id" IS 'Ảnh';
COMMENT ON COLUMN road_report."status" IS 'Xác minh trong 30 phút';
COMMENT ON COLUMN road_report."alert_id" IS 'Cảnh báo được tạo từ tin này';
COMMENT ON COLUMN road_report."verified_by" IS 'Ai xác minh';
COMMENT ON COLUMN road_report."created_at" IS 'Lúc báo';
COMMENT ON TABLE banner IS 'Banner trên trang chủ và trang tỉnh';
COMMENT ON COLUMN banner."id" IS 'Mã';
COMMENT ON COLUMN banner."province_id" IS 'Banner nói về tỉnh nào';
COMMENT ON COLUMN banner."page" IS 'Hiện ở trang chủ hay trang của tỉnh';
COMMENT ON COLUMN banner."media_id" IS 'Ảnh';
COMMENT ON COLUMN banner."link_to" IS 'Nút bấm dẫn tới: lên lộ trình, trang tỉnh, lễ hội, hoặc không có nút';
COMMENT ON COLUMN banner."starts_on" IS 'Hiện từ ngày';
COMMENT ON COLUMN banner."ends_on" IS 'Tới hết ngày; trống là không hạn';
COMMENT ON COLUMN banner."is_active" IS 'Đang bật';
COMMENT ON COLUMN banner."sort" IS 'Thứ tự; mỗi trang hiện tối đa 3 banner đầu';
COMMENT ON COLUMN banner."updated_by" IS 'Ai sửa gần nhất';
COMMENT ON COLUMN banner."updated_at" IS 'Lúc sửa gần nhất';
COMMENT ON TABLE banner_text IS 'Câu trên banner theo ngôn ngữ';
COMMENT ON COLUMN banner_text."banner_id" IS 'Banner';
COMMENT ON COLUMN banner_text."language" IS 'Ngôn ngữ';
COMMENT ON COLUMN banner_text."title" IS 'Câu hiện trên ảnh';
COMMENT ON TABLE article IS 'Bài viết cẩm nang';
COMMENT ON COLUMN article."id" IS 'Mã';
COMMENT ON COLUMN article."province_id" IS 'Bài nói về tỉnh nào';
COMMENT ON COLUMN article."cover_media_id" IS 'Ảnh bìa';
COMMENT ON COLUMN article."status" IS 'Nháp, đang hiện, đã gỡ. Đủ tiếng Việt và tiếng Anh mới đăng được';
COMMENT ON COLUMN article."published_at" IS 'Lúc đăng lần đầu';
COMMENT ON COLUMN article."updated_by" IS 'Ai sửa gần nhất';
COMMENT ON COLUMN article."updated_at" IS 'Lúc sửa gần nhất';
COMMENT ON TABLE article_text IS 'Nội dung bài viết theo ngôn ngữ';
COMMENT ON COLUMN article_text."article_id" IS 'Bài viết';
COMMENT ON COLUMN article_text."language" IS 'Ngôn ngữ';
COMMENT ON COLUMN article_text."title" IS 'Tiêu đề';
COMMENT ON COLUMN article_text."body" IS 'Nội dung';
COMMENT ON TABLE article_place IS 'Điểm dừng được nhắc trong bài';
COMMENT ON COLUMN article_place."article_id" IS 'Bài viết';
COMMENT ON COLUMN article_place."place_id" IS 'Điểm dừng';
COMMENT ON TABLE media_credit IS 'Người chụp và quyền dùng ảnh, video';
COMMENT ON COLUMN media_credit."media_id" IS 'Ảnh, video do nền tảng tự đăng';
COMMENT ON COLUMN media_credit."creator" IS 'Người chụp, quay; hiện dưới ảnh';
COMMENT ON COLUMN media_credit."basis" IS 'Tự chụp, được cho phép, giấy phép mở, chưa rõ. Chưa rõ thì khách không thấy';
COMMENT ON COLUMN media_credit."note" IS 'Loại giấy phép, nơi lưu lời cho phép';
COMMENT ON COLUMN media_credit."confirmed_by" IS 'Ai xác nhận được dùng';
COMMENT ON COLUMN media_credit."confirmed_at" IS 'Lúc xác nhận';
COMMENT ON TABLE travel_news IS 'Tin lễ hội, chợ phiên';
COMMENT ON COLUMN travel_news."id" IS 'Mã';
COMMENT ON COLUMN travel_news."province_id" IS 'Tỉnh';
COMMENT ON COLUMN travel_news."source_url" IS 'Link gốc';
COMMENT ON COLUMN travel_news."expires_on" IS 'Ngày hết hạn';
COMMENT ON COLUMN travel_news."posted_by" IS 'Ai đăng';
COMMENT ON TABLE travel_news_text IS 'Nội dung tin theo ngôn ngữ';
COMMENT ON COLUMN travel_news_text."news_id" IS 'Tin';
COMMENT ON COLUMN travel_news_text."language" IS 'Ngôn ngữ';
COMMENT ON COLUMN travel_news_text."content" IS 'Nội dung ngắn';
COMMENT ON TABLE app_setting IS 'Hạn mức chung';
COMMENT ON COLUMN app_setting."key" IS 'Ví dụ advance_total_cap, ai_monthly_budget';
COMMENT ON COLUMN app_setting."value" IS 'Giá trị';
COMMENT ON COLUMN app_setting."approved_by" IS 'Chủ dự án duyệt';
COMMENT ON COLUMN app_setting."changed_at" IS 'Lúc đổi';
COMMENT ON TABLE daily_metric IS 'Số liệu tổng hợp theo ngày';
COMMENT ON COLUMN daily_metric."id" IS 'Mã';
COMMENT ON COLUMN daily_metric."day" IS 'Ngày';
COMMENT ON COLUMN daily_metric."province_id" IS 'Tỉnh';
COMMENT ON COLUMN daily_metric."partner_id" IS 'Trống là số liệu cả tỉnh';
COMMENT ON COLUMN daily_metric."metric" IS 'Lượt xem, số thẻ, tỷ lệ trả lời, thời gian thường trả lời trong 90 ngày, bỏ hẹn, thời gian phản hồi SOS';
COMMENT ON COLUMN daily_metric."value" IS 'Giá trị. Không chứa tên khách';

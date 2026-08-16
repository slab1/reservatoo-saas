-- Live schema dump from reewcfpjlnufktvahtii.supabase.co
-- Generated 2026-08-16 from the PostgREST OpenAPI spec (105 tables).
-- Reference only — the live DB is dashboard-managed; do NOT apply this file.

CREATE TABLE IF NOT EXISTS public.api_keys (
    id UUID NOT NULL,
    user_id UUID,
    name TEXT NOT NULL,
    key_hash TEXT NOT NULL,
    key_prefix TEXT NOT NULL,
    scopes TEXT[],
    is_active BOOLEAN,
    last_used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    request_count BIGINT,
    monthly_quota BIGINT,
    allowed_ips TEXT[]
);

CREATE TABLE IF NOT EXISTS public.api_usage_logs (
    id UUID NOT NULL,
    api_key_id UUID,
    endpoint TEXT NOT NULL,
    method TEXT NOT NULL,
    status_code INTEGER NOT NULL,
    user_id UUID,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID NOT NULL,
    user_id UUID,
    action TEXT NOT NULL,
    table_name TEXT NOT NULL,
    record_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ,
    event_type TEXT NOT NULL,
    old_data JSONB,
    new_data JSONB
);

CREATE TABLE IF NOT EXISTS public.availability_rules (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    rule_type TEXT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    modification JSONB,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.booking_audit_log (
    id UUID NOT NULL,
    booking_id UUID,
    changed_by UUID,
    change_type TEXT NOT NULL,
    old_data JSONB,
    new_data JSONB,
    changed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.capacity_alerts (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    alert_type TEXT NOT NULL,
    alert_level TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    current_value NUMERIC,
    threshold_value NUMERIC,
    percentage_over_limit NUMERIC,
    affected_resource TEXT,
    peak_hour_status BOOLEAN,
    estimated_resolution_time_minutes INTEGER,
    action_required BOOLEAN,
    action_suggestions JSONB,
    auto_scaling_triggered BOOLEAN,
    status TEXT,
    resolved_at TIMESTAMPTZ,
    resolved_by UUID,
    triggered_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    created_by UUID
);

CREATE TABLE IF NOT EXISTS public.capacity_monitoring (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    restaurant_location_id UUID,
    date_recorded DATE NOT NULL,
    time_slot TIME NOT NULL,
    actual_capacity INTEGER NOT NULL,
    reserved_seats INTEGER,
    available_seats INTEGER,
    waitlist_count INTEGER,
    overbooked_count INTEGER,
    peak_multiplier NUMERIC,
    utilization_percentage NUMERIC,
    capacity_buffer_remaining INTEGER,
    performance_score INTEGER,
    recorded_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.capacity_status_view (
    restaurant_id UUID,
    restaurant_name TEXT,
    admin_id UUID,
    base_capacity INTEGER,
    country_code TEXT,
    region TEXT,
    buffer_percentage NUMERIC,
    overbooking_percentage NUMERIC,
    current_reservations BIGINT,
    dynamic_capacity INTEGER,
    utilization_percentage NUMERIC,
    capacity_status TEXT
);

CREATE TABLE IF NOT EXISTS public.capacity_tolerance_settings (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    overbooking_percentage NUMERIC,
    peak_hour_boost NUMERIC,
    buffer_percentage NUMERIC,
    queue_management_enabled BOOLEAN,
    waitlist_capacity INTEGER,
    emergency_capacity_percentage NUMERIC,
    dynamic_capacity_enabled BOOLEAN,
    peak_hours JSONB,
    seasonal_adjustments JSONB,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    created_by UUID
);

CREATE TABLE IF NOT EXISTS public.chef_bookings (
    id UUID NOT NULL,
    user_id UUID NOT NULL,
    chef_id UUID NOT NULL,
    booking_date DATE NOT NULL,
    booking_time TIME NOT NULL,
    duration INTEGER NOT NULL,
    guest_count INTEGER NOT NULL,
    location TEXT NOT NULL,
    menu_description TEXT,
    special_requests TEXT,
    status TEXT,
    total_amount NUMERIC NOT NULL,
    payment_status TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.chefs (
    id UUID NOT NULL,
    user_id UUID NOT NULL,
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    bio TEXT,
    hourly_rate NUMERIC NOT NULL,
    years_experience INTEGER NOT NULL,
    location TEXT NOT NULL,
    available_dates TEXT[],
    languages TEXT[],
    signature_dishes TEXT[],
    image TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.combination_table_members (
    id UUID NOT NULL,
    combination_id UUID NOT NULL,
    table_id UUID NOT NULL,
    position INTEGER,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.compliance_documents (
    id UUID NOT NULL,
    restaurant_id UUID,
    document_type TEXT,
    issued_date DATE,
    expires_at DATE,
    metadata JSONB,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.countries (
    id UUID NOT NULL,
    country_code TEXT NOT NULL,
    country_name TEXT NOT NULL,
    region TEXT NOT NULL,
    currency_code TEXT NOT NULL,
    currency_symbol TEXT NOT NULL,
    currency_rate_usd NUMERIC,
    is_active BOOLEAN,
    tax_rate NUMERIC,
    compliance_required BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.currency_exchange_rates (
    id UUID NOT NULL,
    from_currency CHAR NOT NULL,
    to_currency CHAR NOT NULL,
    rate NUMERIC NOT NULL,
    rate_source VARCHAR,
    effective_date DATE NOT NULL,
    region VARCHAR,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.customer_preferences (
    id UUID NOT NULL,
    user_id UUID NOT NULL,
    dietary_restrictions TEXT[],
    seating_preferences TEXT,
    communication_preferences JSONB,
    favorite_cuisines TEXT[],
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.email_notifications (
    id UUID NOT NULL,
    user_id UUID,
    recipient_email TEXT NOT NULL,
    type TEXT NOT NULL,
    subject TEXT NOT NULL,
    template TEXT,
    email_data JSONB,
    status TEXT NOT NULL,
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    error_message TEXT,
    provider_message_id TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.error_logs (
    id UUID NOT NULL,
    error_type TEXT NOT NULL,
    message TEXT NOT NULL,
    stack_trace TEXT,
    user_id UUID,
    context JSONB,
    severity TEXT,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.events (
    id UUID NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    location TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.floor_plans (
    id UUID NOT NULL,
    restaurant_id UUID,
    name TEXT NOT NULL,
    layout_data JSONB,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.function_def_backups (
    id INTEGER NOT NULL,
    func_oid OID,
    schema_name TEXT,
    func_name TEXT,
    owner_name TEXT,
    language TEXT,
    security_definer BOOLEAN,
    returns_set BOOLEAN,
    created_at TIMESTAMPTZ,
    definition TEXT
);

CREATE TABLE IF NOT EXISTS public.ingredients (
    id UUID NOT NULL,
    name TEXT NOT NULL,
    unit TEXT NOT NULL,
    unit_size NUMERIC,
    reorder_threshold NUMERIC,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    restaurant_id UUID,
    category TEXT,
    is_active BOOLEAN
);

CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID NOT NULL,
    payment_id UUID,
    reservation_id UUID,
    invoice_number TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL,
    due_date TIMESTAMPTZ,
    paid_at TIMESTAMPTZ,
    pdf_url TEXT,
    line_items JSONB,
    notes TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.loyalty_points (
    id UUID NOT NULL,
    user_id UUID NOT NULL,
    points INTEGER NOT NULL,
    tier TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    lifetime_points INTEGER
);

CREATE TABLE IF NOT EXISTS public.loyalty_points_transactions (
    id UUID NOT NULL,
    user_id UUID NOT NULL,
    points INTEGER NOT NULL,
    transaction_type TEXT NOT NULL,
    description TEXT,
    restaurant_id UUID,
    program_id UUID,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.loyalty_programs (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    name TEXT,
    description TEXT,
    points_per_dollar NUMERIC,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.loyalty_redemptions (
    id UUID NOT NULL,
    user_id UUID NOT NULL,
    reward_id UUID,
    points_used INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.loyalty_rewards (
    id UUID NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    points_required INTEGER NOT NULL,
    is_active BOOLEAN NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.marketing_campaigns (
    id UUID NOT NULL,
    restaurant_id UUID,
    name TEXT NOT NULL,
    description TEXT,
    campaign_type TEXT NOT NULL,
    status TEXT NOT NULL,
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    target_audience JSONB,
    content JSONB,
    metrics JSONB,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.marketing_subscribers (
    id UUID NOT NULL,
    restaurant_id UUID,
    email TEXT NOT NULL,
    name TEXT,
    subscribed_at TIMESTAMPTZ NOT NULL,
    unsubscribed_at TIMESTAMPTZ,
    preferences JSONB,
    source TEXT,
    is_active BOOLEAN
);

CREATE TABLE IF NOT EXISTS public.menu_categories (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    sort_order INTEGER,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.menu_item_ingredients (
    id UUID NOT NULL,
    menu_item_id UUID,
    ingredient_id UUID,
    quantity_required NUMERIC NOT NULL,
    unit TEXT,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.menu_items (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    category_id UUID,
    name TEXT NOT NULL,
    description TEXT,
    price NUMERIC NOT NULL,
    currency_code TEXT,
    image_url TEXT,
    allergens TEXT[],
    dietary_tags TEXT[],
    preparation_time INTEGER,
    is_available BOOLEAN,
    sort_order INTEGER,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.notification_preferences (
    id UUID NOT NULL,
    user_id UUID,
    email_enabled BOOLEAN,
    sms_enabled BOOLEAN,
    push_enabled BOOLEAN,
    booking_confirmations BOOLEAN,
    reservation_reminders BOOLEAN,
    special_offers BOOLEAN,
    system_notifications BOOLEAN,
    marketing_emails BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID NOT NULL,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    data JSONB,
    read BOOLEAN,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    user_id UUID
);

CREATE TABLE IF NOT EXISTS public.order_audit (
    id UUID NOT NULL,
    order_id UUID,
    action TEXT NOT NULL,
    actor_id UUID,
    details JSONB,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.order_items (
    id UUID NOT NULL,
    order_id UUID,
    menu_item_id UUID,
    quantity INTEGER NOT NULL,
    unit_price NUMERIC NOT NULL,
    total_price NUMERIC,
    metadata JSONB,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.orders (
    id UUID NOT NULL,
    restaurant_id UUID,
    reservation_id UUID,
    user_id UUID,
    status TEXT NOT NULL,
    total_amount NUMERIC NOT NULL,
    currency TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.payment_logs (
    id UUID NOT NULL,
    payment_id UUID,
    event_type TEXT NOT NULL,
    event_data JSONB,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.payment_methods (
    id UUID NOT NULL,
    user_id UUID NOT NULL,
    type TEXT NOT NULL,
    provider TEXT NOT NULL,
    provider_payment_method_id TEXT NOT NULL,
    last4 TEXT,
    brand TEXT,
    expiry_month INTEGER,
    expiry_year INTEGER,
    is_default BOOLEAN,
    billing_details JSONB,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.payment_settings (
    restaurant_id UUID NOT NULL,
    is_enabled BOOLEAN,
    requires_deposit BOOLEAN,
    deposit_percentage NUMERIC,
    deposit_amount NUMERIC,
    currency TEXT NOT NULL,
    supported_providers TEXT[],
    auto_capture BOOLEAN,
    allow_partial_payments BOOLEAN,
    minimum_order_amount NUMERIC,
    maximum_order_amount NUMERIC,
    settings JSONB,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.payments (
    id UUID NOT NULL,
    reservation_id UUID,
    user_id UUID NOT NULL,
    restaurant_id UUID,
    amount NUMERIC NOT NULL,
    currency TEXT NOT NULL,
    status TEXT NOT NULL,
    payment_method_id UUID,
    provider TEXT NOT NULL,
    provider_payment_intent_id TEXT,
    provider_charge_id TEXT,
    description TEXT,
    metadata JSONB,
    failure_reason TEXT,
    refunded_amount NUMERIC,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.performance_thresholds (
    id UUID NOT NULL,
    restaurant_id UUID,
    tenant_id UUID,
    response_time_warning_ms INTEGER,
    response_time_critical_ms INTEGER,
    database_response_time_warning_ms INTEGER,
    database_response_time_critical_ms INTEGER,
    requests_per_minute_warning INTEGER,
    requests_per_minute_critical INTEGER,
    concurrent_users_warning INTEGER,
    concurrent_users_critical INTEGER,
    error_rate_warning_percentage NUMERIC,
    error_rate_critical_percentage NUMERIC,
    cpu_usage_warning_percentage NUMERIC,
    cpu_usage_critical_percentage NUMERIC,
    memory_usage_warning_percentage NUMERIC,
    memory_usage_critical_percentage NUMERIC,
    database_connection_usage_warning_percentage NUMERIC,
    database_connection_usage_critical_percentage NUMERIC,
    custom_thresholds JSONB,
    auto_adjust_thresholds BOOLEAN,
    seasonal_adjustments JSONB,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    created_by UUID
);

CREATE TABLE IF NOT EXISTS public.permissions (
    id BIGINT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.plan_features (
    id UUID NOT NULL,
    plan_id UUID,
    feature_key TEXT NOT NULL,
    feature_name TEXT NOT NULL,
    feature_description TEXT,
    is_available BOOLEAN,
    created_at TIMESTAMPTZ,
    feature_id UUID,
    limit_value INTEGER
);

CREATE TABLE IF NOT EXISTS public.plan_usage_logs (
    id UUID NOT NULL,
    restaurant_id UUID,
    plan_id UUID,
    usage_type TEXT NOT NULL,
    usage_count INTEGER,
    usage_period TEXT NOT NULL,
    period_date DATE NOT NULL,
    api_calls_count INTEGER,
    reservations_count INTEGER,
    compliance_checks_count INTEGER,
    security_incidents_count INTEGER,
    feature_usage JSONB,
    usage_date DATE,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID NOT NULL,
    full_name TEXT,
    email TEXT,
    phone_number TEXT,
    avatar_url TEXT,
    preferences JSONB,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    first_name TEXT,
    last_name TEXT,
    address TEXT,
    is_active BOOLEAN,
    last_login TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.promotions (
    id UUID NOT NULL,
    restaurant_id UUID,
    name TEXT NOT NULL,
    description TEXT,
    discount_type TEXT NOT NULL,
    discount_value NUMERIC NOT NULL,
    code TEXT,
    start_date TIMESTAMPTZ,
    end_date TIMESTAMPTZ,
    max_uses INTEGER,
    current_uses INTEGER,
    min_order_amount NUMERIC,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.push_subscriptions (
    id UUID NOT NULL,
    user_id UUID,
    subscription JSONB NOT NULL,
    user_agent TEXT,
    endpoint TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.refunds (
    id UUID NOT NULL,
    payment_id UUID,
    reservation_id UUID,
    amount NUMERIC NOT NULL,
    reason TEXT,
    description TEXT,
    provider_refund_id TEXT,
    status TEXT NOT NULL,
    processed_by UUID,
    metadata JSONB,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    processed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.regional_audit_log (
    id UUID NOT NULL,
    operation_type TEXT NOT NULL,
    table_name TEXT NOT NULL,
    record_id UUID,
    old_values JSONB,
    new_values JSONB,
    user_id UUID,
    ip_address INET,
    user_agent TEXT,
    operation_timestamp TIMESTAMPTZ,
    success BOOLEAN,
    error_message TEXT,
    tenant_id UUID
);

CREATE TABLE IF NOT EXISTS public.regional_compliance (
    id UUID NOT NULL,
    country_code TEXT NOT NULL,
    requirement_type TEXT NOT NULL,
    requirement_name TEXT NOT NULL,
    description TEXT,
    is_mandatory BOOLEAN,
    compliance_cost NUMERIC,
    compliance_notes TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    regulatory_authority TEXT,
    implementation_deadline DATE,
    tenant_id UUID
);

CREATE TABLE IF NOT EXISTS public.regional_compliance_archive (
    id UUID NOT NULL,
    country_code TEXT NOT NULL,
    requirement_type TEXT NOT NULL,
    requirement_name TEXT NOT NULL,
    description TEXT,
    is_mandatory BOOLEAN,
    compliance_cost NUMERIC,
    compliance_notes TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    regulatory_authority TEXT,
    implementation_deadline DATE,
    archived_at TIMESTAMP,
    original_table TEXT
);

CREATE TABLE IF NOT EXISTS public.regional_payment_methods (
    id UUID NOT NULL,
    country_code TEXT NOT NULL,
    payment_method TEXT NOT NULL,
    method_name TEXT NOT NULL,
    is_active BOOLEAN,
    processing_fee_percent NUMERIC,
    fixed_fee NUMERIC,
    minimum_amount NUMERIC,
    maximum_amount NUMERIC,
    settlement_time_days INTEGER,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    requires_encryption BOOLEAN,
    supports_3ds BOOLEAN,
    tenant_id UUID,
    is_recurring_supported BOOLEAN
);

CREATE TABLE IF NOT EXISTS public.regional_performance (
    id UUID NOT NULL,
    country_code TEXT NOT NULL,
    metric_name TEXT NOT NULL,
    metric_value NUMERIC,
    baseline_value NUMERIC,
    performance_ratio NUMERIC,
    period_start TIMESTAMPTZ,
    period_end TIMESTAMPTZ,
    data_source TEXT,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.regional_plan_features (
    id UUID NOT NULL,
    plan_id UUID,
    country_code TEXT NOT NULL,
    feature_key TEXT NOT NULL,
    feature_name TEXT NOT NULL,
    feature_description TEXT,
    is_available BOOLEAN,
    regional_restriction TEXT,
    customization_notes TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    tenant_id UUID
);

CREATE TABLE IF NOT EXISTS public.regional_plan_pricing (
    id UUID NOT NULL,
    plan_id UUID,
    country_code TEXT NOT NULL,
    price_monthly NUMERIC NOT NULL,
    price_yearly NUMERIC NOT NULL,
    currency_code TEXT NOT NULL,
    pricing_strategy TEXT,
    purchasing_power_parity NUMERIC,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    effective_date DATE,
    expiry_date DATE,
    tenant_id UUID
);

CREATE TABLE IF NOT EXISTS public.reservation_order_items (
    id UUID NOT NULL,
    reservation_id UUID,
    order_id UUID,
    item_name TEXT NOT NULL,
    item_description TEXT,
    quantity INTEGER NOT NULL,
    unit_price NUMERIC NOT NULL,
    total_price NUMERIC NOT NULL,
    status TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.reservations (
    id UUID NOT NULL,
    restaurant_id UUID,
    table_id UUID,
    reservation_date DATE NOT NULL,
    reservation_time TIME NOT NULL,
    guest_count INTEGER NOT NULL,
    status TEXT,
    special_requests TEXT,
    contact_info JSONB,
    estimated_duration INTERVAL,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    restaurant_location_id UUID,
    party_size INTEGER,
    confirmation_code TEXT NOT NULL,
    combination_id UUID,
    payment_status TEXT,
    total_amount NUMERIC,
    user_id UUID,
    staff_id UUID,
    schedule_id UUID,
    confirmed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    seated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.restaurant_appearance_settings (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    theme JSONB,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.restaurant_customization_preferences (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    preferences JSONB,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.restaurant_gallery (
    id UUID NOT NULL,
    restaurant_id UUID,
    url TEXT NOT NULL,
    caption TEXT,
    created_at TIMESTAMPTZ NOT NULL,
    category TEXT
);

CREATE TABLE IF NOT EXISTS public.restaurant_locations (
    id UUID NOT NULL,
    restaurant_id UUID,
    address JSONB NOT NULL,
    coordinates POINT,
    timezone TEXT,
    contact_info JSONB,
    is_primary BOOLEAN,
    created_at TIMESTAMPTZ,
    owner_id UUID,
    booking_settings JSONB,
    location_name TEXT,
    manager_id UUID,
    email TEXT,
    phone TEXT,
    is_active BOOLEAN,
    is_main_location BOOLEAN,
    city TEXT,
    updated_at TIMESTAMPTZ,
    country TEXT,
    deleted_at TIMESTAMPTZ,
    latitude NUMERIC,
    longitude NUMERIC,
    opening_hours JSONB,
    operating_hours JSONB,
    phone_number TEXT,
    state TEXT,
    zip TEXT,
    zip_code TEXT
);

CREATE TABLE IF NOT EXISTS public.restaurant_partners (
    id UUID NOT NULL,
    user_id UUID,
    business_name TEXT NOT NULL,
    business_email TEXT NOT NULL,
    business_phone TEXT,
    contact_name TEXT,
    business_license TEXT,
    tax_id TEXT,
    subscription_plan_id UUID,
    subscription_status TEXT,
    subscription_start_date TIMESTAMPTZ,
    subscription_end_date TIMESTAMPTZ,
    trial_end_date TIMESTAMPTZ,
    onboarding_completed BOOLEAN,
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    address JSONB,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.restaurant_settings (
    id UUID NOT NULL,
    restaurant_id UUID,
    setting_key TEXT NOT NULL,
    setting_value BOOLEAN,
    plan_required UUID,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.restaurant_staff (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    role TEXT,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    restaurant_location_id UUID
);

CREATE TABLE IF NOT EXISTS public.restaurant_waitlist_settings (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    max_party_size INTEGER,
    notify_staff BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.restaurants (
    id UUID NOT NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    description TEXT,
    cuisine TEXT,
    cuisine_type TEXT,
    price_range INTEGER,
    rating NUMERIC,
    rating_avg NUMERIC,
    rating_count INTEGER,
    capacity INTEGER,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    owner_id UUID,
    country_code TEXT,
    region TEXT,
    currency_code TEXT,
    subscription_plan UUID,
    max_capacity INTEGER,
    has_advanced_analytics BOOLEAN,
    has_api_access BOOLEAN,
    has_custom_branding BOOLEAN,
    plan_features JSONB,
    current_usage JSONB,
    address JSONB,
    amenities TEXT[],
    booking_settings JSONB,
    cancellation_policy JSONB,
    contact_info JSONB,
    features TEXT,
    image_url TEXT,
    images JSONB,
    opening_hours JSONB,
    operating_hours JSONB,
    price TEXT,
    social_media JSONB,
    timezone TEXT,
    user_id UUID,
    plan_id UUID,
    phone TEXT,
    email TEXT,
    website TEXT,
    available_tables INTEGER,
    payment_settings JSONB,
    cuisine_type_raw TEXT[],
    address_json JSONB,
    seating_capacity INTEGER,
    dress_code TEXT,
    average_meal_duration INTERVAL,
    deposit_required BOOLEAN,
    auto_confirm_bookings BOOLEAN,
    parking_info TEXT,
    status TEXT,
    admin_id UUID
);

CREATE TABLE IF NOT EXISTS public.review_likes (
    id UUID NOT NULL,
    review_id UUID,
    user_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.review_reports (
    id UUID NOT NULL,
    review_id UUID,
    user_id UUID NOT NULL,
    reason TEXT NOT NULL,
    description TEXT,
    status TEXT,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID NOT NULL,
    restaurant_id UUID,
    user_id UUID,
    rating INTEGER NOT NULL,
    title TEXT,
    content TEXT,
    helpful_count INTEGER,
    is_verified BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    reservation_id UUID
);

CREATE TABLE IF NOT EXISTS public.role_change_audit (
    id UUID NOT NULL,
    user_id UUID NOT NULL,
    old_role TEXT,
    new_role TEXT,
    changed_by UUID,
    changed_at TIMESTAMPTZ,
    reason TEXT
);

CREATE TABLE IF NOT EXISTS public.roles (
    id TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    permissions JSONB,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.security_events (
    id UUID NOT NULL,
    event_type TEXT NOT NULL,
    user_id UUID,
    restaurant_id UUID,
    country_code TEXT,
    severity TEXT,
    event_data JSONB,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.shift_types (
    id UUID NOT NULL,
    restaurant_id UUID,
    name TEXT NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    color TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    restaurant_location_id UUID
);

CREATE TABLE IF NOT EXISTS public.sms_notifications (
    id UUID NOT NULL,
    user_id UUID,
    phone_number TEXT NOT NULL,
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL,
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    error_message TEXT,
    provider_message_id TEXT,
    cost NUMERIC,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.social_media_posts (
    id UUID NOT NULL,
    restaurant_id UUID NOT NULL,
    content TEXT NOT NULL,
    platform TEXT NOT NULL,
    status TEXT NOT NULL,
    image_url TEXT,
    scheduled_at TIMESTAMPTZ,
    published_at TIMESTAMPTZ,
    likes INTEGER,
    comments INTEGER,
    shares INTEGER,
    reach INTEGER,
    created_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    created_by UUID
);

CREATE TABLE IF NOT EXISTS public.special_event_order_items (
    id UUID NOT NULL,
    special_event_id UUID NOT NULL,
    menu_item_id UUID NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price NUMERIC NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.special_events (
    id UUID NOT NULL,
    title TEXT,
    description TEXT,
    payload JSONB,
    user_id UUID,
    restaurant_id UUID,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    event_date DATE,
    status TEXT,
    internal_notes TEXT,
    location_id UUID
);

CREATE TABLE IF NOT EXISTS public.staff_schedules (
    id UUID NOT NULL,
    restaurant_id UUID,
    staff_id UUID,
    shift_type_id UUID,
    work_date DATE NOT NULL,
    notes TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    restaurant_location_id UUID
);

CREATE TABLE IF NOT EXISTS public.stock_levels (
    id UUID NOT NULL,
    ingredient_id UUID NOT NULL,
    restaurant_id UUID,
    location_id UUID,
    current_quantity NUMERIC NOT NULL,
    unit_cost NUMERIC,
    last_updated TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.stock_transactions (
    id UUID NOT NULL,
    ingredient_id UUID NOT NULL,
    stock_level_id UUID,
    transaction_type TEXT NOT NULL,
    quantity_change NUMERIC NOT NULL,
    unit_cost NUMERIC,
    notes TEXT,
    created_by UUID,
    created_at TIMESTAMPTZ,
    restaurant_id UUID
);

CREATE TABLE IF NOT EXISTS public.stripe_processed_events (
    event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    reservation_id UUID,
    metadata JSONB NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.subscription_features (
    id UUID NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    created_at TIMESTAMPTZ,
    user_id UUID
);

CREATE TABLE IF NOT EXISTS public.subscription_plans (
    id UUID NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    price_monthly NUMERIC NOT NULL,
    price_yearly NUMERIC,
    features JSONB,
    max_locations INTEGER,
    max_staff INTEGER,
    analytics_level TEXT,
    is_active BOOLEAN,
    plan_tier TEXT,
    sort_order INTEGER,
    is_featured BOOLEAN,
    trial_days INTEGER,
    supports_regional_pricing BOOLEAN,
    regional_tier_strategy TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    max_customers INTEGER,
    billing_cycle TEXT,
    trial_period_days INTEGER,
    api_access BOOLEAN,
    custom_branding BOOLEAN,
    white_label BOOLEAN,
    support_level TEXT,
    plan_key VARCHAR
);

CREATE TABLE IF NOT EXISTS public.system_settings (
    key TEXT NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMPTZ,
    updated_by UUID
);

CREATE TABLE IF NOT EXISTS public.table_availability_status (
    table_id UUID,
    reservation_date DATE NOT NULL,
    reservation_time TIME NOT NULL,
    status TEXT,
    reservation_id UUID
);

CREATE TABLE IF NOT EXISTS public.table_combinations (
    id UUID NOT NULL,
    table_a_id UUID,
    table_b_id UUID,
    created_at TIMESTAMPTZ,
    restaurant_location_id UUID,
    is_preferred BOOLEAN NOT NULL,
    priority INTEGER NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL,
    is_active BOOLEAN NOT NULL,
    table_ids UUID[] NOT NULL,
    min_party_size INTEGER,
    max_party_size INTEGER,
    restaurant_id UUID,
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.table_sections (
    id UUID NOT NULL,
    restaurant_location_id UUID,
    name TEXT NOT NULL,
    sort_order INTEGER
);

CREATE TABLE IF NOT EXISTS public.table_status_history (
    table_id UUID,
    old_status TEXT,
    new_status TEXT,
    changed_by UUID,
    change_reason TEXT,
    changed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.tables (
    id UUID NOT NULL,
    table_number TEXT NOT NULL,
    capacity INTEGER NOT NULL,
    restaurant_id UUID,
    location TEXT,
    is_available BOOLEAN,
    created_at TIMESTAMPTZ,
    restaurant_location_id UUID,
    section TEXT,
    min_party_size INTEGER,
    max_party_size INTEGER
);

CREATE TABLE IF NOT EXISTS public.tax_rates (
    id UUID NOT NULL,
    country_code CHAR NOT NULL,
    region VARCHAR,
    tax_type VARCHAR NOT NULL,
    tax_name VARCHAR NOT NULL,
    rate_percent NUMERIC NOT NULL,
    is_inclusive BOOLEAN NOT NULL,
    applies_to TEXT[] NOT NULL,
    compliance_notes TEXT,
    effective_date DATE NOT NULL,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.tenant_isolation_settings (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    restaurant_id UUID,
    database_schema_isolation BOOLEAN,
    connection_pool_isolation BOOLEAN,
    cache_namespace_isolation BOOLEAN,
    queue_isolation BOOLEAN,
    dedicated_cpu_cores NUMERIC,
    dedicated_memory_gb NUMERIC,
    dedicated_storage_gb NUMERIC,
    network_bandwidth_limit_mbps INTEGER,
    min_response_time_ms INTEGER,
    min_uptime_percentage NUMERIC,
    max_cross_tenant_impact_percentage NUMERIC,
    isolation_monitoring_enabled BOOLEAN,
    cross_tenant_performance_tracking BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    is_active BOOLEAN
);

CREATE TABLE IF NOT EXISTS public.tenant_resource_quotas (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    restaurant_id UUID,
    plan_id UUID NOT NULL,
    db_connection_limit INTEGER,
    db_query_timeout_seconds INTEGER,
    db_memory_limit_mb INTEGER,
    db_cpu_share_percentage NUMERIC,
    api_requests_per_minute INTEGER,
    api_concurrent_requests INTEGER,
    api_response_time_limit_ms INTEGER,
    cache_memory_limit_mb INTEGER,
    cache_ttl_seconds INTEGER,
    cache_key_limit INTEGER,
    queue_size_limit INTEGER,
    priority_level INTEGER,
    traffic_priority TEXT,
    resource_isolation_enabled BOOLEAN,
    cross_tenant_impact_limit NUMERIC,
    monitoring_enabled BOOLEAN,
    alert_thresholds JSONB,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    is_active BOOLEAN,
    expires_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.tenant_resource_usage (
    id UUID NOT NULL,
    tenant_id UUID NOT NULL,
    user_id UUID NOT NULL,
    restaurant_id UUID,
    quota_id UUID NOT NULL,
    current_db_connections INTEGER,
    peak_db_connections INTEGER,
    current_api_requests_per_minute INTEGER,
    peak_api_requests_per_minute INTEGER,
    current_cache_usage_mb NUMERIC,
    peak_cache_usage_mb NUMERIC,
    current_queue_size INTEGER,
    peak_queue_size INTEGER,
    average_response_time_ms NUMERIC,
    peak_response_time_ms NUMERIC,
    error_rate_percentage NUMERIC,
    uptime_percentage NUMERIC,
    capacity_warnings JSONB,
    over_limit_alerts JSONB,
    performance_alerts JSONB,
    hour_period_start TIMESTAMPTZ NOT NULL,
    hour_period_end TIMESTAMPTZ NOT NULL,
    recorded_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.usage_analytics (
    id UUID NOT NULL,
    restaurant_id UUID,
    country_code TEXT,
    metric_name TEXT,
    metric_value NUMERIC,
    period_start TIMESTAMPTZ,
    period_end TIMESTAMPTZ,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.user_favorites (
    id UUID NOT NULL,
    user_id UUID,
    restaurant_id UUID,
    menu_item_id UUID,
    created_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID NOT NULL,
    user_id UUID,
    role_id TEXT,
    restaurant_id UUID,
    assigned_at TIMESTAMPTZ,
    assigned_by UUID,
    role TEXT,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.user_roles_unified (
    id UUID,
    user_id UUID,
    role TEXT,
    role_id TEXT,
    restaurant_id UUID,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    first_name TEXT,
    last_name TEXT,
    email TEXT,
    is_active BOOLEAN,
    last_login TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.user_roles_with_customer (
    id UUID,
    user_id UUID,
    role TEXT,
    restaurant_id UUID,
    assigned_by UUID,
    created_at TIMESTAMPTZ,
    full_name TEXT,
    email TEXT,
    avatar_url TEXT
);

CREATE TABLE IF NOT EXISTS public.v_restaurant_locations (
    id UUID,
    restaurant_id UUID,
    address JSONB,
    coordinates POINT,
    timezone TEXT,
    contact_info JSONB,
    is_primary BOOLEAN,
    created_at TIMESTAMPTZ,
    owner_id UUID,
    restaurant JSONB
);

CREATE TABLE IF NOT EXISTS public.v_restaurants (
    id UUID,
    name TEXT,
    slug TEXT,
    description TEXT,
    cuisine TEXT,
    cuisine_type TEXT,
    price_range INTEGER,
    rating NUMERIC,
    rating_avg NUMERIC,
    rating_count INTEGER,
    capacity INTEGER,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    admin_id UUID,
    country_code TEXT,
    region TEXT,
    currency_code TEXT,
    subscription_plan UUID,
    max_capacity INTEGER,
    has_advanced_analytics BOOLEAN,
    has_api_access BOOLEAN,
    has_custom_branding BOOLEAN,
    plan_features JSONB,
    current_usage JSONB,
    address JSONB,
    amenities TEXT[],
    booking_settings JSONB,
    cancellation_policy JSONB,
    contact_info JSONB,
    features TEXT,
    image_url TEXT,
    images JSONB,
    opening_hours JSONB,
    operating_hours JSONB,
    price TEXT,
    social_media JSONB,
    timezone TEXT,
    customer_id UUID,
    plan_id UUID,
    phone TEXT,
    email TEXT,
    website TEXT,
    available_tables INTEGER,
    payment_settings JSONB,
    cuisine_type_raw TEXT[],
    address_json JSONB,
    seating_capacity INTEGER,
    dress_code TEXT,
    average_meal_duration INTERVAL,
    deposit_required BOOLEAN,
    auto_confirm_bookings BOOLEAN,
    parking_info TEXT,
    primary_location_id UUID
);

CREATE TABLE IF NOT EXISTS public.v_restaurants_with_location (
    id UUID,
    name TEXT,
    slug TEXT,
    description TEXT,
    cuisine TEXT,
    cuisine_type TEXT,
    price_range INTEGER,
    rating NUMERIC,
    rating_avg NUMERIC,
    rating_count INTEGER,
    capacity INTEGER,
    is_active BOOLEAN,
    created_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ,
    admin_id UUID,
    country_code TEXT,
    region TEXT,
    currency_code TEXT,
    subscription_plan UUID,
    max_capacity INTEGER,
    has_advanced_analytics BOOLEAN,
    has_api_access BOOLEAN,
    has_custom_branding BOOLEAN,
    plan_features JSONB,
    current_usage JSONB,
    address JSONB,
    amenities TEXT[],
    booking_settings JSONB,
    cancellation_policy JSONB,
    contact_info JSONB,
    features TEXT,
    image_url TEXT,
    images JSONB,
    opening_hours JSONB,
    operating_hours JSONB,
    price TEXT,
    social_media JSONB,
    timezone TEXT,
    customer_id UUID,
    plan_id UUID,
    phone TEXT,
    email TEXT,
    website TEXT,
    available_tables INTEGER,
    payment_settings JSONB,
    cuisine_type_raw TEXT[],
    address_json JSONB,
    seating_capacity INTEGER,
    dress_code TEXT,
    average_meal_duration INTERVAL,
    deposit_required BOOLEAN,
    auto_confirm_bookings BOOLEAN,
    parking_info TEXT,
    primary_location JSONB
);

CREATE TABLE IF NOT EXISTS public.waitlist (
    id UUID NOT NULL,
    restaurant_id UUID,
    user_id UUID,
    party_size INTEGER NOT NULL,
    status TEXT NOT NULL,
    quoted_wait_time INTEGER,
    join_time TIMESTAMPTZ,
    seated_time TIMESTAMPTZ,
    notes TEXT,
    phone_number TEXT,
    notification_sent BOOLEAN,
    reservation_id UUID
);

CREATE TABLE IF NOT EXISTS public.waitlist_audit (
    id UUID NOT NULL,
    entry_id UUID,
    changed_by UUID,
    change_type TEXT NOT NULL,
    old_data JSONB,
    new_data JSONB,
    changed_at TIMESTAMPTZ
);

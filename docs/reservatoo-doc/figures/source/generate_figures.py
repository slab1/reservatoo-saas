import matplotlib
matplotlib.use('Agg')

import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, Polygon, Ellipse
from PIL import Image
import json
import pathlib

OUT = pathlib.Path('/tmp/reservatoo-figures')
C = '#16324f'
BLUE = '#e9f2f8'
GREEN = '#e9f4ee'
GRAY = '#596875'

plt.rcParams.update({
    'font.family': 'DejaVu Sans',
    'font.size': 11,
    'svg.fonttype': 'none'
})

manifest = []


def canvas(id, title, note, size=(12, 8)):
    fig, ax = plt.subplots(figsize=size)
    fig.patch.set_facecolor('white')
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 8)
    ax.axis('off')
    ax.text(
        .3, 7.72, 'RESERVATOO  /  PROJECT FIGURES',
        fontsize=9, color=GRAY
    )
    ax.text(
        .3, 7.25, f'Figure {id}: {title}',
        fontsize=17, weight='bold', color=C
    )
    ax.text(
        .3, .25, note, fontsize=8.3,
        color=GRAY, va='bottom', wrap=True
    )
    return fig, ax


def box(ax, x, y, w, h, text, fill=BLUE, fs=11):
    ax.add_patch(FancyBboxPatch(
        (x, y), w, h,
        boxstyle='round,pad=0.035,rounding_size=0.06',
        facecolor=fill, edgecolor=C, linewidth=1
    ))
    ax.text(
        x + w / 2, y + h / 2, text,
        ha='center', va='center',
        fontsize=fs, color=C, linespacing=1.5
    )


def arrow(ax, a, b, label='', dashed=False):
    ax.annotate(
        '', xy=b, xytext=a,
        arrowprops=dict(
            arrowstyle='->', color=C, lw=1.1,
            linestyle='--' if dashed else '-'
        )
    )
    if label:
        ax.text(
            (a[0] + b[0]) / 2,
            (a[1] + b[1]) / 2 + .12,
            label, ha='center', fontsize=8, color=GRAY,
            bbox=dict(facecolor='white', edgecolor='none', pad=2)
        )


def save(fig, id, title, kind):
    name = 'Figure_' + id.replace('.', '_')
    for ext in ['png', 'svg', 'pdf']:
        fig.savefig(
            OUT / (name + '.' + ext),
            dpi=240, facecolor='white'
        )
    plt.close(fig)
    manifest.append({
        'id': id,
        'title': title,
        'kind': kind,
        'file': name + '.png'
    })


def panels(
    id, title, items, note,
    kind='Illustrative design — not a live screenshot'
):
    fig, ax = canvas(id, title, note)
    n = len(items)
    cols = 2
    rows = (n + 1) // 2
    h = 5.6 / rows - .3
    for i, (head, body) in enumerate(items):
        x = .4 + (i % cols) * 6
        y = 6.5 - (i // cols + 1) * (h + .3)
        box(ax, x, y, 5.4, h, head + '\n\n' + body, fs=11)
    ax.text(.4, 6.75, kind, fontsize=9, color=GRAY)
    save(fig, id, title, kind)


# Figure 1.1
fig, ax = canvas(
    '1.1', 'Industry technology adoption',
    'Sources: TouchBistro (2026); National Restaurant Association (2024); '
    'Nation\'s Restaurant News (2024).\n'
    'Different populations and survey years: percentages are independent '
    'indicators, not parts of one total.'
)

labels = [
    'Use reservation systems\n(full-service operators)',
    'Technology is a\ncompetitive edge',
    'Plan consumer-facing\ntechnology investment',
    'Describe technology\nas leading-edge'
]
vals = [90, 76, 60, 13]

for i, (label, v) in enumerate(zip(labels, vals)):
    y = 5.75 - i * 1.25
    ax.text(.4, y + .22, label, va='center', fontsize=11)
    ax.barh(y + .2, v / 100 * 6, left=4, height=.55, color=C)
    ax.text(
        4 + v / 100 * 6 + .15, y + .2,
        f'{v}%', va='center', weight='bold'
    )

ax.text(4, .85, '0%', fontsize=9)
ax.text(10, .85, '100%', fontsize=9)
save(fig, '1.1', 'Industry technology adoption', 'Literature data chart')


# Figure 1.2
fig, ax = canvas(
    '1.2', 'Problem tree for manual reservations',
    'Sources: ResDiary (2023); ResOS (2023); '
    'National Restaurant Association (2026).\n'
    'No numerical impact is assigned where the writeup provides no measurement.'
)

causes = [
    'Fragmented paper records\nTranscription / lost bookings',
    'No central availability check\nConflicting allocations',
    'No deposit / reminder control\n~\u00a38,000 annual no-show cost',
    'No shared floor status\nUncertain table availability',
    'No remote reporting\nManual report compilation',
    'Verbal confirmation only\nNo persistent confirmation'
]

for i, t in enumerate(causes):
    x = .4 + (i % 3) * 4
    y = 5.6 - (i // 3) * 1.25
    box(ax, x, y, 3.3, .95, t, fs=9)
    arrow(ax, (x + 1.65, y), (6, 3.7))

box(ax, 3.5, 2.7, 5, 1,
    'Inefficient manual reservation management', GREEN)

for i, t in enumerate([
    'Lower operational efficiency',
    'Reduced customer trust',
    'Revenue leakage\n2.8% median full-service margin'
]):
    x = .4 + i * 4
    box(ax, x, 1.05, 3.3, 1, t, fs=10)
    arrow(ax, (6, 2.7), (x + 1.65, 2.05))

save(fig, '1.2', 'Problem tree for manual reservations',
     'Conceptual problem diagram')


# Figure 3.0
fig, ax = canvas(
    '3.0', 'Agile sprint timeline',
    'Source: Chapter 3, \u00a73.2.2. Iteration order is documented; '
    'dates and durations were not supplied.\n'
    'Equal-width blocks show sequence only, not measured calendar duration.'
)

for i, (h, t) in enumerate([
    ('Requirements', 'Actors, use cases\nDomain model'),
    ('Data tier', 'Schema, RLS\nSeed data'),
    ('Booking', 'Availability\nDiner flow'),
    ('Payments / floor', 'PaymentIntents\nWebhook / Realtime'),
    ('Evaluation', 'Tests, hardening\nDocumentation')
]):
    x = .4 + i * 2.35
    box(ax, x, 3.6, 2.05, 2.3,
        f'SPRINT {i + 1}\n\n{h}\n{t}', fs=9)
    ax.text(x + 1, 2.9, '\u25c8 Review gate',
            ha='center', fontsize=9, color=C)
    if i < 4:
        arrow(ax, (x + 2.05, 4.7), (x + 2.35, 4.7))

ax.text(
    .5, 1.7,
    'Acceptance criteria \u2192 stakeholder review \u2192 next iteration',
    fontsize=13, color=C
)

save(fig, '3.0', 'Agile sprint timeline',
     'Ordinal development timeline')


# Figure 3.A
fig, ax = canvas(
    '3.A', 'Existing manual reservation process',
    'Source: Chapter 3, \u00a73.3.1\u20133.3.2. '
    'This is the analysed baseline, not the deployed software.'
)

for i, t in enumerate([
    'START',
    'Customer calls / walks in',
    'Staff checks availability from memory',
    'Record guest / date / time in notebook',
    'Provide verbal confirmation',
    'END'
]):
    y = 6.3 - i * .87
    box(ax, .8, y, 6, .6, t, fs=10)
    if i < 5:
        arrow(ax, (3.8, y), (3.8, y - .27))

box(
    ax, 7.6, 2.3, 3.7, 3.3,
    'Failure points\n\n'
    'Slow handling\n'
    'Double booking / lost records\n'
    'No remote access\n'
    'Manual reports\n'
    'No automated confirmation\n'
    'Peak-period overload',
    fs=10
)

save(fig, '3.A', 'Existing manual reservation process',
     'Process flowchart')


# Figure 3.1
fig, ax = canvas(
    '3.1', 'High-level system architecture',
    'Source: package.json; src/integrations/supabase/client.ts; '
    'supabase/functions/.\n'
    'Client data requests use Auth + RLS; secret payment operations '
    'run only in Edge Functions.'
)

box(
    ax, .6, 5.1, 10.8, 1.25,
    'CLIENT  \u00b7  React 18 / Vite 7 SPA\n'
    'React Router \u00b7 TanStack Query \u00b7 shadcn/ui \u00b7 supabase-js'
)

box(ax, .6, 2.8, 3.1, 1.25,
    'Supabase APIs\nAuth \u00b7 REST \u00b7 Realtime', fs=10)
box(ax, 4.5, 2.8, 3.1, 1.25,
    'Edge Functions (Deno)\nPayments \u00b7 webhook \u00b7 email', fs=10)
box(ax, 8.4, 2.8, 3, 1.25,
    'External services\nStripe \u00b7 email provider', fs=10)
box(ax, 2, 1.05, 8, 1,
    'PostgreSQL\nRow-Level Security \u00b7 reservation / payment data')

arrow(ax, (2.1, 5.1), (2.1, 4.05), 'HTTPS / JWT')
arrow(ax, (6, 5.1), (6, 4.05), 'invoke function')
arrow(ax, (2.1, 2.8), (4, 2.05), 'REST / RLS')
arrow(ax, (6, 2.8), (6, 2.05), 'server-side writes')
arrow(ax, (7.6, 3.7), (8.4, 3.7), 'Stripe API')
arrow(ax, (8.4, 3.15), (7.6, 3.15), 'signed webhook')
arrow(ax, (3.1, 4.05), (3.1, 5.1), 'WebSocket', True)

save(fig, '3.1', 'High-level system architecture',
     'Implementation architecture diagram')


# Figure 3.2
fig, ax = canvas(
    '3.2', 'Use-case model',
    'Source: Chapter 3 use cases UC1\u2013UC9. Actors group capabilities; '
    'database roles remain more granular.\n'
    'Payment is conditional on a required deposit; include means a '
    'mandatory reused use case.'
)

uses = [
    'UC1  Register / log in',
    'UC2  Search / check availability',
    'UC3  Place reservation',
    'UC4  Pay required deposit',
    'UC5  View / cancel own booking',
    'UC6  Manage tables / floor',
    'UC7  Manage reservations',
    'UC8  Manage users / restaurants',
    'UC9  Reports / analytics'
]

for i, t in enumerate(uses):
    y = 6.15 - i * .57
    ax.add_patch(Ellipse(
        (6.3, y), 4.2, .46,
        facecolor=BLUE, edgecolor=C
    ))
    ax.text(6.3, y, t, ha='center', va='center', fontsize=9)

for x, y, t in [
    (.9, 5.7, 'Diner'),
    (.9, 2.5, 'Staff'),
    (10.6, 3.4, 'Super admin')
]:
    box(ax, x - .7, y - .3, 1.5, .65, t, fs=10)

for i in [0, 1, 2, 3, 4]:
    arrow(ax, (1.7, 5.7), (4.2, 6.15 - i * .57))

for i in [0, 5, 6]:
    arrow(ax, (1.7, 2.5), (4.2, 6.15 - i * .57))

for i in [0, 5, 6, 7, 8]:
    arrow(ax, (9.9, 3.4), (8.4, 6.15 - i * .57))

ax.text(
    4.1, .7,
    'UC3 includes UC2; UC4 extends UC3 when a deposit is required.',
    fontsize=9, color=C
)

save(fig, '3.2', 'Use-case model', 'Use-case diagram')


# Sequence diagram helper
def sequence(id, title, actors, steps, note):
    fig, ax = canvas(id, title, note)
    xs = [
        .7 + i * 10.6 / (len(actors) - 1)
        for i in range(len(actors))
    ]
    for x, a in zip(xs, actors):
        box(ax, x - .65, 6.25, 1.3, .55, a, fs=8)
        ax.plot(
            [x, x], [1.05, 6.25],
            linestyle='--', lw=.8, color=GRAY
        )
    import textwrap
    for i, (a, b, t) in enumerate(steps):
        y = 5.92 - i * 4.6 / max(len(steps) - 1, 1)
        arrow(ax, (xs[a], y), (xs[b], y), '', b < a)
        ax.text(
            (xs[a] + xs[b]) / 2, y + .07,
            textwrap.fill(t, 34),
            ha='center', fontsize=8, color=C,
            bbox=dict(facecolor='white', edgecolor='none', pad=1)
        )
    save(fig, id, title, 'Sequence diagram')


# Figure 3.3
sequence(
    '3.3',
    'Reservation and deposit confirmation',
    ['Diner', 'React UI', 'Edge function',
     'PostgreSQL', 'Stripe', 'Webhook'],
    [
        (0, 1, 'Select date, time and guests'),
        (1, 3, 'Availability RPC (JWT / RLS)'),
        (3, 1, 'Candidate tables'),
        (1, 3, 'Create pending reservation'),
        (1, 2, 'Request PaymentIntent'),
        (2, 3, 'Read reservation / payment settings'),
        (2, 4, 'Create PaymentIntent'),
        (2, 1, 'Return client secret'),
        (1, 4, 'Stripe Elements: confirmCardPayment'),
        (4, 5, 'payment_intent.succeeded (async)'),
        (5, 3, 'Verify signature; dedupe; update payment / booking'),
        (5, 4, 'Acknowledge webhook')
    ],
    'Source: create-payment-intent/index.ts; StripePaymentForm.tsx; '
    'stripe-webhook/index.ts.\n'
    'Corrects the writeup\'s Checkout redirect: the implementation uses '
    'PaymentIntents + Stripe Elements.'
)


# Figure 3.3b
sequence(
    '3.3b',
    'Staff table-turnover interactions',
    ['Staff', 'Dashboard', 'Supabase API', 'PostgreSQL', 'Realtime'],
    [
        (0, 1, 'Guest arrives: select reservation'),
        (1, 2, 'Request authorised status change'),
        (2, 3, 'RLS-scoped update'),
        (3, 4, 'Publish allowed change'),
        (4, 1, 'Refresh connected floor view'),
        (0, 1, 'After dining: request cleaning'),
        (1, 2, 'Update floor state'),
        (2, 3, 'Persist authorised change'),
        (0, 1, 'After cleaning: release table'),
        (1, 2, 'Set available'),
        (2, 3, 'Persist availability'),
        (3, 4, 'Notify subscribers')
    ],
    'Conceptual operational sequence from Chapter 3.3b; cleaning is a '
    'design state, not verified as an implemented DB enum.\n'
    'Do not interpret this diagram as evidence of a measured Realtime '
    'propagation time.'
)


# Figure 3.4
fig, ax = canvas(
    '3.4', 'Core entity\u2013relationship model',
    'Source: repository schema / API types. Core entities only; nullable '
    'foreign keys allow optional relationships.\n'
    '1 \u2192 0..N denotes one parent to zero or more child records. '
    'Attribute lists are abbreviated.'
)

entities = [
    (.3, 4.5, 3, 1.8,
     'PROFILES\nid (PK)\nfull_name \u00b7 email'),
    (4.5, 4.5, 3, 1.8,
     'RESTAURANTS\nid (PK)\nowner_id (FK) \u00b7 name'),
    (8.7, 4.5, 3, 1.8,
     'TABLES\nid (PK) \u00b7 restaurant_id (FK)\ntable_number \u00b7 capacity'),
    (4.5, 1.7, 3, 2,
     'RESERVATIONS\nid (PK) \u00b7 user_id (FK)\n'
     'restaurant_id (FK) \u00b7 table_id (FK)\ndate \u00b7 time \u00b7 status'),
    (.3, 1.7, 3, 2,
     'USER_ROLES\nid (PK) \u00b7 user_id (FK)\nrestaurant_id (FK) \u00b7 role'),
    (8.7, 2.4, 3, 1.3,
     'PAYMENTS\nid (PK) \u00b7 reservation_id (FK)\namount \u00b7 currency \u00b7 status'),
    (8.7, .8, 3, 1.1,
     'STRIPE_PROCESSED_EVENTS\nevent_id (PK)\nreservation_id (FK)')
]

for x, y, w, h, t in entities:
    box(ax, x, y, w, h, t, fs=9)

for a, b, l in [
    ((3.3, 5.5), (4.5, 5.5), '1 \u2192 0..N'),
    ((7.5, 5.5), (8.7, 5.5), '1 \u2192 0..N'),
    ((6, 4.5), (6, 3.7), '1 \u2192 0..N'),
    ((10.2, 4.5), (7.5, 3.4), '1 \u2192 0..N'),
    ((1.8, 4.5), (4.5, 3.4), '1 \u2192 0..N'),
    ((1.8, 4.5), (1.8, 3.7), '1 \u2192 0..N'),
    ((7.5, 3), (8.7, 3), '1 \u2192 0..N'),
    ((7.5, 2), (8.7, 1.4), '1 \u2192 0..N')
]:
    arrow(ax, a, b, l)

save(fig, '3.4', 'Core entity\u2013relationship model',
     'Abbreviated ER diagram')


# Figure 3.5
panels(
    '3.5',
    'Booking input design',
    [
        ('(a) Date and time',
         'Calendar / date input\nAvailable time selector\nContinue \u2192'),
        ('(b) Party details',
         'Guest-count selector\nSpecial requests\n\u2190 Back     Continue \u2192'),
        ('(c) Table selection',
         'Check availability\nTable number / capacity\nVisual table selection'),
        ('(d) Reservation summary',
         'Date \u00b7 time \u00b7 guests \u00b7 selected table\n'
         'Special requests \u00b7 deposit\nComplete reservation')
    ],
    'Source: MultistepBookingFormSteps.tsx. This is a source-derived input '
    'schematic, not a captured booking session.'
)


# Figure 3.6
panels(
    '3.6',
    'Administrative input design',
    [
        ('(a) Table definition',
         'Table number \u00b7 capacity\nSection / floor \u00b7 availability\nSave table'),
        ('(b) Reservation decision',
         'Reservation reference \u00b7 current state\n'
         'Approve / cancel / seat\nAuthorised restaurant scope'),
        ('(c) User-role assignment',
         'Select user \u00b7 role \u00b7 restaurant\nConfirm assignment\n'
         'Database-enforced authorisation'),
        ('Evidence status',
         'Management pages require a signed-in\n'
         'authorised account. No account data\nor permissions were changed.')
    ],
    'Source: Chapter 3 \u00a73.4.5. Design schematics; authenticated forms '
    'could not be captured in this environment.'
)


# Figure 4.1
panels(
    '4.1',
    'Technology stack and rationale',
    [
        ('Presentation',
         'React 18 \u00b7 shadcn/ui \u00b7 Tailwind\nReusable accessible interface'),
        ('Application',
         'Vite 7 \u00b7 Router \u00b7 TanStack Query\nStatic SPA / navigation / server state'),
        ('Backend and data',
         'Supabase Auth \u00b7 PostgreSQL / RLS\n'
         'Edge Functions (Deno) \u00b7 Realtime'),
        ('External payment service',
         'Stripe PaymentIntents / Elements\nProcessor-managed card handling')
    ],
    'Source: package.json and implementation files. Selected technologies '
    'are shown without unsupported deployment guarantees.',
    'Implementation stack diagram'
)


# Figure 4.2
fig, ax = canvas(
    '4.2', 'Authentication and role-based destinations',
    'Login image: actual local preview, 8 October 2026. Role destinations: '
    'conceptual access map.\n'
    'Staff / admin screens were not captured while authenticated; '
    'Supabase is externally managed.'
)

try:
    im = Image.open('/tmp/browser/figures/login.png').crop(
        (400, 95, 885, 545)
    )
    ax.imshow(im, extent=(.4, 5.6, 1.2, 6.35), aspect='auto')
except FileNotFoundError:
    box(ax, 2.5, 3.8, 3.1, 1.25, 'Login screenshot\n(not available)', BLUE, 10)

for y, h, t in [
    (5.25, 'Diner', 'Browse restaurants / own reservations'),
    (3.45, 'Restaurant staff', 'Scoped floor / reservation management'),
    (1.65, 'Administrator', 'Users / restaurants / reporting')
]:
    box(ax, 6.2, y, 5.3, 1.25, h + '\n' + t, fs=10)

save(fig, '4.2', 'Authentication and role-based destinations',
     'Actual login capture + conceptual role map')


# Figure 4.3
panels(
    '4.3',
    'Booking workflow views',
    [
        ('(a) Availability request',
         'Restaurant \u00b7 date \u00b7 time\nGuest count\nCheck availability'),
        ('(b) Candidate tables',
         'Table number \u00b7 capacity\nAvailable choices\nSelect table'),
        ('(c) Confirmation view',
         'Reservation reference\nDate \u00b7 time \u00b7 guests \u00b7 table\nBooking / payment state'),
        ('Capture status',
         'These views are process schematics.\n'
         'No reservation was created and\nno payment was attempted.')
    ],
    'Source: booking components and Chapter 4.2.2. Schematics substitute '
    'for unavailable authenticated flow captures.'
)


# Figure 4.4
panels(
    '4.4',
    'Deposit payment and confirmation',
    [
        ('(a) Embedded card payment',
         'Stripe Elements card input\nDeposit associated with reservation\n'
         'confirmCardPayment'),
        ('(b) Payment confirmation',
         'PaymentIntent success\nSigned webhook confirmation\n'
         'Reservation / payment update')
    ],
    'Source: StripePaymentForm.tsx and Stripe webhook. No payment keys or '
    'card details were used.\n'
    'This is a payment-flow schematic, NOT a Stripe test-mode screenshot.'
)


# Figure 4.5
fig, ax = canvas(
    '4.5', 'Managerial floor-status design',
    'Illustrative floor layout based on Chapter 4.2.4, not a live management '
    'screenshot.\n'
    'Table numbers / states below are illustrative, not restaurant records; '
    'cleaning is a design concept.'
)

ax.text(
    .5, 6.7, 'DESIGN SCHEMATIC \u2014 no live occupancy measurements',
    fontsize=10, color=GRAY
)

for i, t in enumerate([
    'T1\nAvailable', 'T2\nReserved', 'T3\nOccupied',
    'T4\nCleaning', 'T5\nAvailable', 'T6\nReserved'
]):
    box(
        ax,
        .6 + (i % 3) * 3.7,
        4.4 - (i // 3) * 1.7,
        3.1, 1.25, t,
        GREEN if 'Available' in t else BLUE
    )

box(
    ax, .6, 1.15, 10.5, .8,
    'Seat guest \u2192 dining / occupied \u2192 cleaning \u2192 release / available',
    fs=12
)

save(fig, '4.5', 'Managerial floor-status design',
     'Illustrative floor schematic')


# Figure 4.6
fig, ax = canvas(
    '4.6', 'Testing strategy pyramid',
    'Source: Chapter 4.3.1 and repository test configuration '
    '(Jest / Testing Library; browser scripts).\n'
    'Layer widths describe testing strategy, not executed-case counts. '
    'UAT n=10 is reported in the writeup, not independently verified.'
)

levels = [
    (1.1, 2.1, 10.3, 8.6,
     'UNIT\nJest \u00b7 function and component checks'),
    (2.2, 3.25, 8.6, 6.6,
     'INTEGRATION\nAPI / database behaviour'),
    (3.35, 4.4, 6.6, 4.6,
     'CONCURRENCY / SECURITY\nRLS \u00b7 conflicts \u00b7 signatures'),
    (4.5, 6.4, 4.6, .6,
     'E2E / UAT\nBrowser flows \u00b7 acceptance')
]

for low, high, bw, tw, t in levels:
    ax.add_patch(Polygon(
        [
            (6 - bw / 2, low),
            (6 + bw / 2, low),
            (6 + tw / 2, high),
            (6 - tw / 2, high)
        ],
        facecolor=BLUE, edgecolor=C
    ))
    ax.text(
        6, (low + high) / 2, t,
        ha='center', va='center', fontsize=10, color=C
    )

save(fig, '4.6', 'Testing strategy pyramid',
     'Testing strategy diagram')


# Figure 4.7
fig, ax = canvas(
    '4.7', 'Reported evaluation and evidence status',
    'Source: uploaded writeup, Chapter 4.3.2\u20134.3.3. Reported findings are '
    'NOT a fresh test run.\n'
    'Raw timing samples and participant task logs were not supplied; '
    'no measured latency or UAT chart is invented.'
)

box(
    ax, .5, 4.5, 5.1, 1.9,
    'WRITEUP-REPORTED TEST CASES\n'
    '8 pass / 0 fail\n'
    'TC01\u2013TC08; independent execution not verified',
    GREEN, 11
)

box(
    ax, 6.3, 4.5, 5.1, 1.9,
    'RAW RESULTS NOT PROVIDED\n'
    'Per-level executed counts: unavailable\n'
    'No dataset for a verified pass-rate chart',
    BLUE, 10
)

box(
    ax, .5, 1.6, 5.1, 2.1,
    'AVAILABILITY / REALTIME\n'
    'Writeup reports: availability within 500 ms\n'
    'Realtime updates within 1 second\n'
    'These are bounds, not measured samples',
    BLUE, 10
)

box(
    ax, 6.3, 1.6, 5.1, 2.1,
    'USER ACCEPTANCE\n'
    'Writeup reports: 10 participants\n'
    'Task-completion logs: unavailable\n'
    'No numeric completion rate asserted',
    BLUE, 10
)

save(fig, '4.7', 'Reported evaluation and evidence status',
     'Reported results with explicit evidence limitations')


# Export manifest
(OUT / 'manifest.json').write_text(json.dumps(manifest, indent=2))
print('Generated', len(manifest), 'figures')

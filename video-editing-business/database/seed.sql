-- =====================================================================
-- SU.FRAMES - sample seed data (idempotent: safe to run repeatedly)
-- Run after schema.sql. Does NOT create admin accounts
-- (use `npm run create-admin` or the ADMIN_EMAIL/ADMIN_PASSWORD bootstrap).
-- Settings use ON CONFLICT DO NOTHING so admin edits are never overwritten.
-- =====================================================================

-- ---------------------------------------------------------------------
-- website_settings
-- ---------------------------------------------------------------------
INSERT INTO website_settings (key, value) VALUES
  ('business_name',       to_jsonb('SU.FRAMES'::text)),
  ('tagline',             to_jsonb('Professional Video Editing Studio'::text)),
  ('logo_url',            to_jsonb(''::text)),
  ('favicon_url',         to_jsonb(''::text)),
  ('hero_badge',          to_jsonb('Trusted by 350+ creators & brands'::text)),
  ('hero_heading',        to_jsonb('Your Vision. Our Editing. Your Story.'::text)),
  ('hero_subtitle',       to_jsonb('Professional Video Editing That Makes Your Content Stand Out.'::text)),
  ('hero_background_url', to_jsonb(''::text)),
  ('hero_primary_cta',    to_jsonb('Get Started'::text)),
  ('hero_secondary_cta',  to_jsonb('Explore Our Work'::text)),
  ('about_heading',       to_jsonb('Editors Who Care About Your Story'::text)),
  ('about_content',       to_jsonb($$SU.FRAMES is a team of passionate video editors, colorists and motion designers helping creators, businesses and couples turn raw footage into scroll-stopping content. From punchy Instagram Reels to cinematic wedding films, we combine storytelling, pacing and polish to make every frame count.

We work remotely with clients across India and worldwide, with transparent pricing, fast turnaround and revisions until you love the result.$$::text)),
  ('about_image_url',     to_jsonb(''::text)),
  ('about_points',        '["Experienced editors for every content format","Transparent, affordable pricing in INR","Fast 24-72 hour turnaround on most projects","Revisions included with every package","Secure handling of your footage","Direct WhatsApp support"]'::jsonb),
  ('seo_title',           to_jsonb('SU.FRAMES | Professional Video Editing Services - Reels, YouTube, Wedding'::text)),
  ('seo_description',     to_jsonb('SU.FRAMES offers professional video editing for Instagram Reels, YouTube, weddings, podcasts, ads, motion graphics, thumbnails and color grading. Affordable pricing and fast delivery.'::text)),
  ('og_image_url',        to_jsonb(''::text)),
  ('whatsapp_number',     to_jsonb('919876543210'::text)),
  ('whatsapp_message',    to_jsonb('Hi SU.FRAMES! I would like to know more about your video editing services.'::text)),
  ('phone',               to_jsonb('+91 98765 43210'::text)),
  ('email',               to_jsonb('hello@suframes.com'::text)),
  ('address',             to_jsonb('Hyderabad, Telangana, India (Remote studio - serving clients worldwide)'::text)),
  ('working_hours',       to_jsonb('Mon - Sat: 10:00 AM - 8:00 PM IST'::text)),
  ('footer_description',  to_jsonb('Professional video editing for creators, brands and couples. Reels, YouTube, weddings, ads and more - delivered fast.'::text)),
  ('footer_text',         to_jsonb('© 2026 SU.FRAMES. All rights reserved.'::text)),
  ('currency',            to_jsonb('INR'::text)),
  ('currency_symbol',     to_jsonb('₹'::text)),
  ('pricing_note',        to_jsonb('Prices are indicative. Final quotes depend on footage length, complexity and turnaround. Custom packages available on request.'::text)),
  ('contact_heading',     to_jsonb('Let''s Create Something Amazing'::text)),
  ('contact_subtitle',    to_jsonb('Tell us about your project and we will get back to you within a few hours with a quote.'::text)),
  ('section_headings',    '{
     "services":      {"title": "Our Services", "subtitle": "Everything you need to make your videos stand out"},
     "portfolio":     {"title": "Our Work", "subtitle": "A glimpse of projects we have edited for our clients"},
     "pricing":       {"title": "Simple, Transparent Pricing", "subtitle": "Choose a package that fits your content and budget"},
     "how_it_works":  {"title": "How It Works", "subtitle": "From raw footage to final video in four easy steps"},
     "why_choose_us": {"title": "Why Choose SU.FRAMES", "subtitle": "Quality editing, honest pricing and real support"},
     "testimonials":  {"title": "What Our Clients Say", "subtitle": "Creators and businesses who trust us with their content"},
     "about":         {"title": "About Us", "subtitle": "The team behind your next great video"},
     "contact":       {"title": "Get In Touch", "subtitle": "Share your requirements and get a quote today"}
   }'::jsonb),
  ('how_it_works',        '[
     {"title": "Choose Your Service", "description": "Pick the editing service or package that matches your content goals.", "icon": "MousePointerClick"},
     {"title": "Share Your Videos and Requirements", "description": "Send your footage link, references and instructions through our simple form.", "icon": "UploadCloud"},
     {"title": "Our Editors Start Working", "description": "A dedicated editor crafts your video with pacing, effects, music and color.", "icon": "Wand2"},
     {"title": "Receive Your Final Edited Video", "description": "Review the draft, request revisions and download your polished final video.", "icon": "Download"}
   ]'::jsonb),
  ('why_choose_us',       '[
     {"title": "Professional Editing", "description": "Skilled editors with years of experience across every content format.", "icon": "Award"},
     {"title": "Affordable Pricing", "description": "Studio-quality edits at prices that work for creators and small businesses.", "icon": "BadgeIndianRupee"},
     {"title": "Fast Delivery", "description": "Most projects delivered within 24-72 hours, with express options available.", "icon": "Zap"},
     {"title": "Creative Designs", "description": "Trendy transitions, captions, motion graphics and eye-catching thumbnails.", "icon": "Palette"},
     {"title": "Revisions Available", "description": "Every package includes revisions so the final video is exactly right.", "icon": "RefreshCw"},
     {"title": "Customer Support", "description": "Quick responses on WhatsApp and email throughout your project.", "icon": "Headphones"},
     {"title": "Quality Output", "description": "Crisp exports in up to 4K, optimized for every platform.", "icon": "Gem"}
   ]'::jsonb),
  ('stats',               '[
     {"label": "Videos Edited", "value": 1200, "suffix": "+"},
     {"label": "Happy Clients", "value": 350, "suffix": "+"},
     {"label": "Avg Delivery", "value": 48, "suffix": " hrs"},
     {"label": "Rating", "value": 4.9, "suffix": "/5"}
   ]'::jsonb),
  ('privacy_policy',      to_jsonb($$Last updated: January 2026

SU.FRAMES ("we", "us", "our") respects your privacy. This policy explains what information we collect, how we use it and the choices you have.

## Information We Collect
When you submit an enquiry we collect your name, email address, WhatsApp number, project requirements, reference links and any files you choose to upload. We also record basic technical data such as your IP address to prevent spam and abuse.

## How We Use Your Information
We use your information only to respond to your enquiry, prepare quotations, deliver your edited videos, provide customer support and send updates about your project. We do not sell or rent your personal information to anyone.

## Your Footage and Files
Footage and files you share with us are used solely for editing your project. We do not publish your content in our portfolio without your explicit permission. Project files may be deleted from our systems after delivery and a reasonable retention period.

## Third-Party Services
We use trusted providers for hosting, databases, media storage and email delivery. These providers process data on our behalf under their own security and privacy commitments.

## Data Security
We use industry-standard measures including encrypted connections and access controls to protect your information. No method of transmission over the internet is completely secure, but we work hard to protect your data.

## Your Rights
You may request access to, correction of or deletion of your personal information at any time by contacting us at hello@suframes.com.

## Contact Us
If you have any questions about this privacy policy, please email hello@suframes.com or message us on WhatsApp.$$::text)),
  ('terms_conditions',    to_jsonb($$Last updated: January 2026

By using the SU.FRAMES website and services you agree to the following terms.

## Services
SU.FRAMES provides video editing, motion graphics, thumbnail design, color grading and related creative services. The exact scope, deliverables and timeline of each project are agreed with you before work begins.

## Quotations and Payments
Prices shown on the website are indicative. A final quotation is shared after reviewing your requirements. An advance payment may be required before work starts, with the remaining balance due before the final delivery of high-resolution files.

## Revisions
Each package includes the number of revisions stated in the package. Additional revisions or changes outside the original scope may be charged separately.

## Delivery
Delivery timelines start once we receive all footage, assets and the advance payment. We make every effort to meet deadlines; delays caused by late feedback or missing assets may extend the timeline.

## Content Ownership
You retain full ownership of your footage and the final edited video. You confirm that you have the rights to all footage, music and assets you provide. SU.FRAMES may showcase completed work in its portfolio only with your permission.

## Cancellations and Refunds
If you cancel after work has started, the advance payment may be retained to cover work already completed. Refunds, where applicable, are handled case by case.

## Limitation of Liability
SU.FRAMES is not liable for indirect or consequential losses arising from the use of our services. Our total liability is limited to the amount paid for the specific project.

## Contact
For any questions about these terms, contact us at hello@suframes.com.$$::text))
ON CONFLICT (key) DO NOTHING;

-- ---------------------------------------------------------------------
-- social_links
-- ---------------------------------------------------------------------
INSERT INTO social_links (platform, label, url, sort_order, is_active)
SELECT v.platform, v.label, v.url, v.sort_order, TRUE
FROM (VALUES
  ('instagram', 'Instagram', 'https://instagram.com/suframes',   1),
  ('youtube',   'YouTube',   'https://youtube.com/@suframes',    2),
  ('facebook',  'Facebook',  'https://facebook.com/suframes',    3),
  ('whatsapp',  'WhatsApp',  'https://wa.me/919876543210',       4),
  ('website',   'Website',   'https://suframes.vercel.app',      5)
) AS v(platform, label, url, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM social_links);

-- ---------------------------------------------------------------------
-- services
-- ---------------------------------------------------------------------
INSERT INTO services (title, slug, short_description, description, icon, image_url, starting_price, currency, delivery_time, features, sort_order) VALUES
  ('Instagram Reels Editing', 'instagram-reels-editing',
   'Scroll-stopping Reels with trendy cuts, captions and music.',
   'We turn your raw clips into engaging vertical Reels built to hold attention from the first second. Expect fast-paced cuts, animated captions, trending transitions and beat-synced music. Perfect for creators, influencers and brands growing on Instagram.',
   'Instagram', 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&q=70&auto=format',
   299, 'INR', '24-48 hours',
   '["Animated captions & subtitles","Trending transitions & effects","Beat-synced music","9:16 export optimized for Reels"]'::jsonb, 1),
  ('YouTube Shorts Editing', 'youtube-shorts-editing',
   'Punchy Shorts designed for retention and replays.',
   'Our Shorts edits focus on strong hooks, tight pacing and loop-friendly endings that boost watch time. We add captions, zooms, sound effects and on-screen text to keep viewers watching. Ideal for repurposing long videos into viral clips.',
   'Smartphone', 'https://images.unsplash.com/photo-1611162616305-c69b3fa7fbe0?w=800&q=70&auto=format',
   399, 'INR', '24-48 hours',
   '["Hook-first editing","Dynamic zooms & sound effects","Bold on-screen captions","Repurposing from long videos"]'::jsonb, 2),
  ('YouTube Long Video Editing', 'youtube-long-video-editing',
   'Complete editing for vlogs, tutorials and long-form content.',
   'We handle everything from rough cut to final export for your long-form YouTube videos. That includes removing mistakes, adding B-roll, graphics, music, chapters and color correction. Your channel gets a consistent, professional look in every upload.',
   'Youtube', 'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&q=70&auto=format',
   999, 'INR', '2-4 days',
   '["Cuts, jump cuts & pacing","B-roll, graphics & lower thirds","Music & sound design","Color correction & 4K export"]'::jsonb, 3),
  ('Promotional Video Editing', 'promotional-video-editing',
   'High-impact promos for launches, events and offers.',
   'Launch products, events and campaigns with promotional videos that grab attention. We combine strong messaging, motion text, music and brand colors into a clear call to action. Delivered in formats for social media, websites and ads.',
   'Megaphone', 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=800&q=70&auto=format',
   1499, 'INR', '2-3 days',
   '["Brand-aligned visuals","Kinetic typography","Licensed music selection","Multiple aspect ratios"]'::jsonb, 4),
  ('Cinematic Video Editing', 'cinematic-video-editing',
   'Film-style edits with mood, rhythm and rich color.',
   'Give your footage a cinematic feel with storytelling-driven edits, smooth transitions and film-grade color. We pay attention to rhythm, sound design and atmosphere. Great for travel films, short films, brand stories and music videos.',
   'Clapperboard', 'https://images.unsplash.com/photo-1536240478700-b869070f9279?w=800&q=70&auto=format',
   1999, 'INR', '3-5 days',
   '["Story-driven sequencing","Cinematic color grading","Sound design & atmosphere","Speed ramps & smooth transitions"]'::jsonb, 5),
  ('Wedding Video Editing', 'wedding-video-editing',
   'Emotional wedding films, teasers and highlight reels.',
   'We craft beautiful wedding films that capture every emotion, ritual and celebration. Choose from teasers, highlight films, full-length ceremony edits and Instagram reels. Every film is color graded and set to music that fits your story.',
   'Heart', 'https://images.unsplash.com/photo-1519741497674-611481863552?w=800&q=70&auto=format',
   2999, 'INR', '5-10 days',
   '["Teaser & highlight films","Full ceremony edits","Cinematic color grading","Romantic music & storytelling"]'::jsonb, 6),
  ('Business Advertisement Editing', 'business-advertisement-editing',
   'Ad creatives that convert for Meta, YouTube and more.',
   'We edit performance-focused ad creatives for businesses of every size. Our ads use clear hooks, product highlights, captions and strong calls to action. We can deliver multiple variations for A/B testing across platforms.',
   'Briefcase', 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=800&q=70&auto=format',
   1499, 'INR', '2-3 days',
   '["Conversion-focused hooks","Product & offer highlights","A/B test variations","Platform-ready exports"]'::jsonb, 7),
  ('Podcast Editing', 'podcast-editing',
   'Clean audio and engaging multi-cam video podcasts.',
   'We edit audio and video podcasts with clean sound, multi-camera switching and removed filler words. Add intros, outros, lower thirds and captions for a polished show. We can also cut highlight clips for social media promotion.',
   'Mic', 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=800&q=70&auto=format',
   799, 'INR', '2-3 days',
   '["Noise reduction & audio cleanup","Multi-cam switching","Intro, outro & lower thirds","Social highlight clips"]'::jsonb, 8),
  ('Motion Graphics', 'motion-graphics',
   'Animated titles, logos, explainers and infographics.',
   'Bring ideas to life with custom motion graphics, animated logos and explainer visuals. We design clean animations that match your brand style. Perfect for intros, product explainers, data stories and social content.',
   'Sparkles', NULL,
   1199, 'INR', '3-5 days',
   '["Logo animations & intros","Animated infographics","Explainer animations","Brand-matched styles"]'::jsonb, 9),
  ('Thumbnail Designing', 'thumbnail-designing',
   'Click-worthy YouTube thumbnails that boost CTR.',
   'Our thumbnail designs use bold text, expressive faces and high-contrast colors to stand out in search and suggestions. We follow proven CTR principles while keeping your channel branding consistent. Fast turnaround with revisions included.',
   'Image', NULL,
   199, 'INR', '12-24 hours',
   '["High-CTR layouts","Bold typography","Background removal & effects","2 design concepts"]'::jsonb, 10),
  ('Color Grading', 'color-grading',
   'Professional color correction and cinematic looks.',
   'We correct exposure, white balance and skin tones, then apply a consistent cinematic look across your footage. Whether it is LOG footage or phone video, we make it look its best. Custom LUT-based looks available.',
   'Palette', NULL,
   699, 'INR', '1-3 days',
   '["Color correction & balancing","Skin tone matching","Cinematic LUT looks","LOG footage grading"]'::jsonb, 11),
  ('Custom Video Editing', 'custom-video-editing',
   'Have something unique? We will tailor the edit for you.',
   'Not sure which service fits your project? Tell us what you need and we will build a custom editing plan and quote. From corporate videos to documentaries and course content, we have you covered.',
   'Wand2', NULL,
   499, 'INR', 'As agreed',
   '["Tailored editing plan","Flexible scope & pricing","Dedicated editor","Any format or platform"]'::jsonb, 12)
ON CONFLICT (slug) DO NOTHING;

-- ---------------------------------------------------------------------
-- pricing_packages
-- ---------------------------------------------------------------------
INSERT INTO pricing_packages (service_id, group_name, name, description, price, discount_percent, currency, is_starting_price, features, delivery_time, revisions, note, is_popular, sort_order)
SELECT (SELECT id FROM services WHERE slug = v.slug), v.group_name, v.name, v.description, v.price, v.discount, 'INR',
       v.starting, v.features::jsonb, v.delivery, v.revisions, v.note, v.popular, v.sort_order
FROM (VALUES
  ('instagram-reels-editing', 'Instagram Reel Editing', 'Basic', 'Clean, simple edits for everyday Reels.', 299.00, 0.00, FALSE,
   '["Up to 30 seconds","Basic cuts & transitions","Background music","Simple captions"]', '48 hours', '1 revision', NULL, FALSE, 1),
  ('instagram-reels-editing', 'Instagram Reel Editing', 'Standard', 'Engaging Reels with trendy effects and captions.', 499.00, 10.00, FALSE,
   '["Up to 60 seconds","Trending transitions & effects","Animated captions","Beat-synced music","Sound effects"]', '24-48 hours', '2 revisions', 'Launch offer: 10% off', TRUE, 2),
  ('instagram-reels-editing', 'Instagram Reel Editing', 'Premium', 'Fully produced Reels with motion graphics.', 799.00, 0.00, FALSE,
   '["Up to 90 seconds","Advanced effects & motion graphics","Premium animated captions","Color grading","Sound design","Priority delivery"]', '24 hours', '3 revisions', NULL, FALSE, 3),

  ('youtube-shorts-editing', 'YouTube Shorts', 'Basic', 'Quick, clean Shorts edits.', 399.00, 0.00, FALSE,
   '["Up to 30 seconds","Hook-first cut","Captions","Background music"]', '48 hours', '1 revision', NULL, FALSE, 1),
  ('youtube-shorts-editing', 'YouTube Shorts', 'Standard', 'Retention-focused Shorts with zooms and SFX.', 699.00, 0.00, FALSE,
   '["Up to 60 seconds","Dynamic zooms & cuts","Bold animated captions","Sound effects","Loop-friendly ending"]', '24-48 hours', '2 revisions', NULL, TRUE, 2),
  ('youtube-shorts-editing', 'YouTube Shorts', 'Premium', 'Viral-style Shorts with full production.', 999.00, 0.00, FALSE,
   '["Up to 60 seconds","Motion graphics & B-roll","Premium captions","Color grading","Sound design","Priority delivery"]', '24 hours', '3 revisions', NULL, FALSE, 3),

  ('youtube-long-video-editing', 'YouTube Long Videos', 'Basic', 'Essential editing for long-form videos.', 999.00, 0.00, FALSE,
   '["Up to 10 minutes","Cuts & mistake removal","Background music","Basic titles"]', '3 days', '1 revision', NULL, FALSE, 1),
  ('youtube-long-video-editing', 'YouTube Long Videos', 'Standard', 'Polished, engaging videos for growing channels.', 1499.00, 0.00, FALSE,
   '["Up to 20 minutes","B-roll & lower thirds","Music & sound effects","Color correction","Chapters & end screen"]', '2-3 days', '2 revisions', NULL, TRUE, 2),
  ('youtube-long-video-editing', 'YouTube Long Videos', 'Premium', 'Full production for professional channels.', 2499.00, 0.00, FALSE,
   '["Up to 30 minutes","Motion graphics & animations","Advanced sound design","Cinematic color grading","Free thumbnail design","4K export"]', '2-4 days', '3 revisions', NULL, FALSE, 3),

  ('wedding-video-editing', 'Wedding Video Editing', 'Wedding Film', 'Teasers, highlight films and full ceremony edits.', 2999.00, 0.00, TRUE,
   '["Wedding teaser (1-2 min)","Highlight film (4-8 min)","Cinematic color grading","Romantic music selection","Full ceremony edit (add-on)"]', '5-10 days', '2 revisions', 'Final price depends on footage hours and deliverables.', FALSE, 1),

  ('promotional-video-editing', 'Promotional Videos', 'Promo Video', 'Promos for products, events and campaigns.', 1499.00, 0.00, TRUE,
   '["Up to 60 seconds","Brand colors & logo","Kinetic typography","Licensed music","Multiple aspect ratios"]', '2-3 days', '2 revisions', 'Final price depends on length and complexity.', FALSE, 1)
) AS v(slug, group_name, name, description, price, discount, starting, features, delivery, revisions, note, popular, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM pricing_packages);

-- ---------------------------------------------------------------------
-- video_categories
-- ---------------------------------------------------------------------
INSERT INTO video_categories (name, slug, sort_order) VALUES
  ('Instagram Reels',         'instagram-reels',         1),
  ('Cinematic Edits',         'cinematic-edits',         2),
  ('YouTube Videos',          'youtube-videos',          3),
  ('Wedding Videos',          'wedding-videos',          4),
  ('Promotional Videos',      'promotional-videos',      5),
  ('Business Advertisements', 'business-advertisements', 6),
  ('Motion Graphics',         'motion-graphics',         7)
ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------
-- portfolio_videos (public Google sample videos that allow hotlinking)
-- ---------------------------------------------------------------------
INSERT INTO portfolio_videos (title, description, category_id, video_url, thumbnail_url, duration_seconds, aspect_ratio, is_featured, is_active, sort_order)
SELECT v.title, v.description, (SELECT id FROM video_categories WHERE slug = v.cat),
       'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/' || v.file || '.mp4',
       'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/images/' || v.file || '.jpg',
       v.duration, v.aspect, v.featured, TRUE, v.sort_order
FROM (VALUES
  ('Cinematic Travel Film',       'A moody, color-graded travel edit with speed ramps and sound design.',      'cinematic-edits',         'TearsOfSteel',       734, '16:9', TRUE,  1),
  ('Fantasy Short Film Edit',     'Story-driven short film edit with cinematic grading and atmosphere.',        'cinematic-edits',         'Sintel',             888, '16:9', TRUE,  2),
  ('Product Launch Promo',        'High-energy promotional video with kinetic typography and music sync.',      'promotional-videos',      'ForBiggerBlazes',     15, '16:9', TRUE,  3),
  ('Adventure Reel',              'Fast-paced Instagram Reel with trending transitions and captions.',          'instagram-reels',         'ForBiggerEscapes',    15, '16:9', FALSE, 4),
  ('Fun Brand Commercial',        'Playful business advertisement highlighting product benefits.',              'business-advertisements', 'ForBiggerFun',        60, '16:9', FALSE, 5),
  ('Road Trip Vlog',              'YouTube vlog edit with B-roll, music and smooth pacing.',                    'youtube-videos',          'ForBiggerJoyrides',   15, '16:9', FALSE, 6),
  ('Social Ad Creative',          'Short, punchy ad creative built for Meta and YouTube campaigns.',            'business-advertisements', 'ForBiggerMeltdowns',  15, '16:9', FALSE, 7),
  ('Animated Story Showcase',     'Motion graphics and animation showcase with custom titles.',                 'motion-graphics',         'ElephantsDream',     653, '16:9', FALSE, 8)
) AS v(title, description, cat, file, duration, aspect, featured, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM portfolio_videos);

-- ---------------------------------------------------------------------
-- testimonials
-- ---------------------------------------------------------------------
INSERT INTO testimonials (customer_name, customer_role, avatar_url, rating, review, is_featured, is_active, sort_order)
SELECT v.name, v.role, NULL, v.rating, v.review, v.featured, TRUE, v.sort_order
FROM (VALUES
  ('Priya Sharma',   'Lifestyle Creator, 180K Instagram followers', 5::smallint,
   'SU.FRAMES completely changed how my Reels perform. The captions and transitions are always on trend and my engagement has nearly doubled. Super quick delivery too!', TRUE, 1),
  ('Rahul Verma',    'Tech YouTuber, 250K subscribers', 5::smallint,
   'I send raw footage and get back a polished video with B-roll, graphics and perfect pacing. They understand my style and save me hours every week.', TRUE, 2),
  ('Ananya & Karthik', 'Wedding Clients, Bengaluru', 5::smallint,
   'Our wedding highlight film made our entire family cry happy tears. Beautiful color, lovely music and every special moment captured perfectly.', TRUE, 3),
  ('Vikram Reddy',   'Founder, UrbanBrew Cafe', 4::smallint,
   'The ad creatives they made for our cafe launch brought in a lot of new customers. Professional work at a very reasonable price.', FALSE, 4),
  ('Sneha Iyer',     'Host, The Chai Talks Podcast', 5::smallint,
   'Clean audio, smooth multi-cam switching and great highlight clips for social media. Our podcast finally looks as good as it sounds.', FALSE, 5),
  ('Arjun Mehta',    'Fitness Coach & Creator', 4::smallint,
   'Fast turnaround and easy communication on WhatsApp. The Shorts they edit for me consistently get more views than my old ones.', FALSE, 6)
) AS v(name, role, rating, review, featured, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM testimonials);

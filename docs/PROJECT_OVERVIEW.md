# AI Virtual Nail Studio

## Project Overview and Technical Development Plan

**Project type:** Responsive web application\
**Initial platform:** Web\
**Frontend and application backend:** Next.js\
**AI / computer vision backend:** Python + FastAPI\
**Database:** MongoDB\
**Project status:** Planning and initial environment setup\
**Initial target market:** Sri Lanka

------------------------------------------------------------------------

## 1. Project Summary

AI Virtual Nail Studio is a web application that allows a user to upload
a photograph of their hand, select a nail-polish colour or nail-art
design, and preview how it could look on their own fingernails.

The core experience is a realistic virtual try-on. The system should
preserve the user's original hand photograph and modify only the nail
areas. It should not replace the hand with an entirely AI-generated
image.

The application will also include a nail-polish catalogue and shopping
functionality. The initial technical priority, however, is to prove that
realistic nail detection, segmentation, and colour rendering can work
reliably.

### Core user journey

1.  A user opens the website.
2.  The user uploads a suitable photograph of their hand, or later
    captures one using a device camera.
3.  The application sends the image for nail detection and segmentation.
4.  The user chooses a polish colour or supported design.
5.  The system applies the selected appearance to the detected nail
    regions.
6.  The user views the preview, switches colours, compares results, and
    can save or download a look.
7.  The user can browse the associated products and, in a later phase,
    purchase them.

### Main value proposition

**Try nail colours and designs on a photograph of your own hand before
deciding what you like.**

------------------------------------------------------------------------

## 2. Product Goals

### Initial product goals

-   Provide a responsive experience on desktop, tablet, and mobile
    browsers.
-   Allow users to upload hand photographs.
-   Detect fingernails and identify their boundaries.
-   Apply selected colours only within nail regions.
-   Preserve realistic lighting, texture, highlights, and shadows as
    much as possible.
-   Let users switch between colours without repeatedly uploading the
    same photograph.
-   Provide a catalogue of colours and nail-art designs.
-   Allow users to save or download their preferred previews.
-   Establish a clean foundation for product browsing and e-commerce
    functionality.

### Out of scope for the first technical prototype

These features should not delay the initial virtual try-on proof of
concept:

-   Native Android and iOS applications.
-   Live camera AR try-on.
-   A complex multi-vendor marketplace.
-   Advanced recommendation systems.
-   User subscriptions or premium plans.
-   Custom nail-polish manufacturing or inventory operations.

------------------------------------------------------------------------

## 3. Confirmed Technical Decisions

  -----------------------------------------------------------------------
  Area                                Decision
  ----------------------------------- -----------------------------------
  Initial platform                    Responsive web application

  Future installable experience       PWA can be evaluated later

  Frontend                            Next.js App Router

  Language                            TypeScript

  Styling                             Tailwind CSS

  UI components                       shadcn/ui, where useful

  Application backend                 Next.js Route Handlers

  AI backend                          Separate Python service

  AI API framework                    FastAPI

  Image processing                    OpenCV and Pillow

  Hand landmark detection             MediaPipe to be evaluated

  Nail segmentation                   Nail-specific segmentation model to
                                      be selected or developed

  Database                            MongoDB with Mongoose

  Image storage                       Cloud storage provider to be
                                      selected

  Version control                     Git and GitHub

  Containerization                    Docker and Docker Compose

  Initial frontend deployment         Vercel
  candidate                           

  AI deployment                       A Python-compatible cloud/container
                                      host to be selected
  -----------------------------------------------------------------------

### Why web first?

A responsive web application can be opened from a mobile or desktop
browser without requiring users to install a native application.
Browsers can support image uploads and, with permission and device
support, camera capture.

A PWA may be considered later if an installable app-like experience is
useful. Native mobile development is not required for the first release.

### Why separate Next.js and Python?

Next.js is responsible for the web experience and application
functionality. Python is responsible for computer-vision processing.

Keeping image-processing workloads separate makes it easier to develop,
test, and scale the AI component without mixing it into the main
application.

------------------------------------------------------------------------

## 4. System Architecture

### High-level architecture

``` text
                    USER
                     |
                     v
          NEXT.JS RESPONSIVE WEB APP
          - Home and navigation
          - Photo upload
          - Colour and design selection
          - Try-on preview
          - Product catalogue
          - Saved looks
                     |
                     v
             NEXT.JS BACKEND
             - Route Handlers
             - Authentication
             - Input validation
             - Product and colour APIs
             - Saved-look APIs
             - Order APIs (later)
                     |
            +--------+---------+
            |                  |
            v                  v
      PYTHON AI SERVICE     MONGODB
      - Image validation    - Users
      - Hand detection      - Products
      - Nail segmentation   - Colours
      - Colour rendering    - Designs
      - Preview output      - Saved looks
            |
            v
       IMAGE STORAGE
       - Original images
       - Processed previews
       - Product images
```

### Request flow for virtual try-on

1.  The browser uploads a hand photograph and selected colour to a
    Next.js server endpoint.
2.  The Next.js backend validates the request and applies upload limits
    and security checks.
3.  The Next.js backend sends the image and processing options to the
    Python AI service.
4.  The AI service validates and processes the image.
5.  The service identifies the hand and fingernails.
6.  A nail-specific segmentation method produces masks for the nail
    regions.
7.  The rendering pipeline applies the chosen colour within the masks.
8.  The service returns a processed image or a storage reference.
9.  Next.js returns the result to the browser.
10. The browser displays the preview and allows the user to try another
    colour.

### Important architecture rules

-   The original image must remain unchanged.
-   Processed images should be separate outputs.
-   The browser must not call private AI service credentials or internal
    service URLs directly.
-   The AI service should not be publicly exposed without appropriate
    authentication and request controls.
-   Large image files should be handled safely and should not be stored
    permanently without a clear retention policy.
-   The AI service should return useful errors when an image cannot be
    processed.
-   The system should not claim a result is accurate if nail detection
    or segmentation fails.

------------------------------------------------------------------------

## 5. Technology Responsibilities

### Next.js application

Responsibilities:

-   Website pages and layouts.
-   Responsive user interface.
-   Photo upload experience.
-   Colour and design selection.
-   Preview display and comparison.
-   User authentication.
-   Product catalogue.
-   Saved looks.
-   Administrative functionality.
-   Server-side API endpoints that communicate with the AI service.

### Python AI service

Responsibilities:

-   Image validation and decoding.
-   Hand detection or hand-region localization.
-   Nail localization.
-   Nail segmentation.
-   Colour blending and realistic rendering.
-   Returning processed images and processing metadata.

### MongoDB

Planned data collections:

  Collection     Purpose
  -------------- ---------------------------------------
  `users`        User accounts and profile information
  `products`     Nail-polish products
  `colours`      Colour catalogue and colour metadata
  `designs`      Nail-art design catalogue
  `savedLooks`   User-saved virtual try-on results
  `carts`        Shopping cart data
  `orders`       Purchase records, in a later phase
  `reviews`      Product reviews, in a later phase

### Image storage

A cloud image-storage service will be selected later. Candidate options
include Cloudinary and Amazon S3.

Store image files in object storage rather than placing binary image
data directly in MongoDB documents. MongoDB can store the corresponding
file references and metadata.

------------------------------------------------------------------------

## 6. Computer-Vision and Virtual Try-On Plan

This is the most technically important and challenging part of the
project.

### Processing pipeline

``` text
Input photograph
      |
      v
Image validation
      |
      v
Hand detection / localization
      |
      v
Finger and nail localization
      |
      v
Nail-specific segmentation
      |
      v
Nail masks
      |
      v
Colour and finish rendering
      |
      v
Blend with original photograph
      |
      v
Processed preview
```

### Hand detection is not nail segmentation

A hand-landmark model can help identify hand position and finger
landmarks. It does not automatically provide an accurate mask of the
nail surface.

The project therefore needs a nail-specific segmentation solution.
Options to investigate include:

-   Finding and evaluating an existing nail-segmentation model or
    dataset with appropriate licensing.
-   Fine-tuning a suitable segmentation model using correctly annotated
    nail photographs.
-   Building a segmentation workflow that combines model predictions
    with image-processing refinement.

The model must be tested across different skin tones, nail shapes, nail
lengths, lighting conditions, camera angles, and image qualities.

### Candidate tools

  Tool        Possible role
  ----------- -------------------------------------------------------
  MediaPipe   Hand landmarks and finger localization
  OpenCV      Image processing, masks, blending, colour operations
  Pillow      Image loading, conversion, and basic manipulation
  PyTorch     Training or running a segmentation model, if selected
  FastAPI     Exposing the image-processing pipeline as an API

These are candidate tools, not a guarantee that a particular model will
deliver accurate nail masks. Model selection should follow a small
technical evaluation.

### Realistic colour rendering

A basic colour overlay may look artificial. The rendering process should
aim to:

-   Keep the colour inside the nail mask.
-   Preserve natural nail highlights.
-   Preserve shadows and surface texture.
-   Avoid colouring surrounding skin.
-   Support different polish finishes where technically feasible.
-   Handle imperfect segmentation gracefully.

A useful initial prototype should support a single solid colour before
attempting complex patterns, French tips, gradients, glitter, or
detailed nail art.

### Prototype success criteria

The first AI prototype should demonstrate that:

1.  A suitable hand photograph can be uploaded.
2.  The system can locate the visible fingernails.
3.  The nail masks are sufficiently accurate for a controlled test set.
4.  A selected solid colour can be applied without noticeably affecting
    surrounding skin.
5.  The original photograph remains available and unchanged.
6.  The user can select another colour and receive an updated preview.

The team should define measurable quality targets after creating a
representative test dataset.

------------------------------------------------------------------------

## 7. Initial User-Facing Features

### Home page

-   Brand introduction.
-   Clear virtual try-on call to action.
-   Featured colours or designs.
-   Explanation of how try-on works.
-   Product discovery sections.

### Virtual Studio

This is the main product experience.

-   Upload hand photograph.
-   Show image preview.
-   Validate image quality and orientation.
-   Display detected nail regions.
-   Select a nail-polish colour.
-   Apply the selected colour.
-   Switch colours without re-uploading.
-   Compare original and processed photographs.
-   Reset the preview.
-   Save or download a result.

### Colour Library

-   Colour swatches.
-   Colour names and hexadecimal values.
-   Colour categories.
-   Finish types such as glossy or matte, where supported.
-   Search and filtering.

### Nail Art Library

-   Browse supported designs.
-   Preview designs on the user's photograph.
-   Start with a small, well-tested collection.
-   Add more complex designs after solid-colour rendering works.

### Product Catalogue

-   Product listing.
-   Product details.
-   Brand, price, finish, and colour information.
-   Product images.
-   Link a product to its corresponding try-on colour.

### User Collection

-   Saved previews.
-   Favourite colours.
-   Saved designs.
-   Delete saved items.

### Admin Dashboard

-   Manage products.
-   Manage colours.
-   Manage designs.
-   Review catalogue data.
-   Manage product availability.

------------------------------------------------------------------------

## 8. Proposed Repository Structure

Use a monorepo: one Git repository containing the Next.js application,
Python service, and project documentation.

``` text
nail-studio/
│
├── apps/
│   └── web/
│       ├── public/
│       ├── src/
│       │   ├── app/
│       │   │   ├── (store)/
│       │   │   ├── studio/
│       │   │   ├── products/
│       │   │   ├── account/
│       │   │   ├── admin/
│       │   │   └── api/
│       │   ├── components/
│       │   │   ├── ui/
│       │   │   ├── layout/
│       │   │   ├── studio/
│       │   │   └── products/
│       │   ├── features/
│       │   ├── lib/
│       │   ├── hooks/
│       │   ├── types/
│       │   └── styles/
│       ├── .env.local
│       └── package.json
│
├── services/
│   └── ai-service/
│       ├── app/
│       │   ├── api/
│       │   ├── core/
│       │   ├── schemas/
│       │   ├── services/
│       │   └── vision/
│       ├── tests/
│       ├── main.py
│       ├── requirements.txt
│       └── .env
│
├── docs/
│   ├── PROJECT_OVERVIEW.md
│   ├── REQUIREMENTS.md
│   ├── ARCHITECTURE.md
│   └── AI_PROTOTYPE.md
│
├── docker-compose.yml
├── .gitignore
└── README.md
```

This is the planned structure. The first setup can be simpler, and
folders should be added when their modules are implemented.

------------------------------------------------------------------------

## 9. Local Development Setup

### Prerequisites

-   Windows 10 or 11.
-   VS Code.
-   Git.
-   Node.js 20.9 or newer.
-   npm.
-   Python 3.11 for the initial AI environment.
-   Docker Desktop (can be configured after the two applications run
    independently).

Check installed versions:

``` powershell
node --version
npm --version
python --version
git --version
docker --version
```

### Create the project root

``` powershell
mkdir nail-studio
cd nail-studio

mkdir apps
mkdir services
mkdir docs
```

### Create Next.js application

``` powershell
cd apps
npx create-next-app@latest web
```

Recommended choices:

  Prompt             Choice
  ------------------ --------------------
  TypeScript         Yes
  Linter             ESLint
  React Compiler     No initially
  Tailwind CSS       Yes
  `src/` directory   Yes
  App Router         Yes
  Import alias       Keep default `@/*`

Return to the root:

``` powershell
cd ..
```

Run the frontend:

``` powershell
cd apps/web
npm run dev
```

Open `http://localhost:3000`.

### Create the Python service

Open another terminal at the project root:

``` powershell
cd services
mkdir ai-service
cd ai-service

py -3.11 -m venv .venv
```

Activate the environment in PowerShell:

``` powershell
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, allow it for the current process:

``` powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

Install the initial dependencies:

``` powershell
python -m pip install --upgrade pip
pip install "fastapi[standard]" python-multipart pillow
```

Create `main.py`:

``` python
from fastapi import FastAPI

app = FastAPI(
    title="Nail Studio AI Service",
    description="AI and computer vision service for virtual nail try-on",
    version="0.1.0"
)

@app.get("/")
async def root():
    return {
        "message": "Nail Studio AI Service is running"
    }

@app.get("/health")
async def health():
    return {
        "status": "healthy",
        "service": "ai-service"
    }
```

Run the service:

``` powershell
fastapi dev main.py
```

Verify:

-   `http://127.0.0.1:8000`
-   `http://127.0.0.1:8000/docs`
-   `http://127.0.0.1:8000/health`

Expected health response:

``` json
{
  "status": "healthy",
  "service": "ai-service"
}
```

### Environment configuration

Create `apps/web/.env.local`:

``` env
AI_SERVICE_URL=http://127.0.0.1:8000
```

This variable is server-side only. Do not expose the internal AI service
URL through a `NEXT_PUBLIC_` variable.

Create a `.gitignore` at the repository root:

``` gitignore
node_modules/
.venv/
__pycache__/
*.pyc

.next/
out/
dist/

.env
.env.local
.env.*.local

uploads/
```

### Local service addresses

  Service          Local address
  ---------------- --------------------------------
  Next.js          `http://localhost:3000`
  FastAPI          `http://127.0.0.1:8000`
  FastAPI docs     `http://127.0.0.1:8000/docs`
  FastAPI health   `http://127.0.0.1:8000/health`

------------------------------------------------------------------------

## 10. API Design -- Initial Proposal

The exact request and response schemas will be finalized when
implementing the modules.

### Next.js application APIs

  Method   Endpoint                 Purpose
  -------- ------------------------ --------------------------
  GET      `/api/colours`           List available colours
  GET      `/api/products`          List products
  GET      `/api/products/:id`      Get product details
  POST     `/api/try-on`            Request a virtual try-on
  GET      `/api/saved-looks`       List saved looks
  POST     `/api/saved-looks`       Save a look
  DELETE   `/api/saved-looks/:id`   Delete a saved look

Authentication endpoints and order APIs will be defined in the relevant
development phase.

### Python AI service APIs

  Method   Endpoint                  Purpose
  -------- ------------------------- ----------------------------------
  GET      `/health`                 Service health check
  POST     `/api/v1/segment-nails`   Detect and segment nail regions
  POST     `/api/v1/render`          Apply a selected polish colour
  POST     `/api/v1/try-on`          Run the complete try-on pipeline

The initial health endpoint is implemented first. The image-processing
endpoints are planned, not yet implemented.

------------------------------------------------------------------------

## 11. Security, Privacy, and Reliability

Hand photographs must be handled carefully.

Initial requirements:

-   Accept only supported image formats.
-   Validate file contents rather than trusting file extensions.
-   Set file-size and image-dimension limits.
-   Reject malformed or unsupported images.
-   Avoid exposing internal service credentials.
-   Use HTTPS in production.
-   Restrict access to private user images.
-   Obtain clear user consent before processing photographs.
-   Define how long original and processed images are retained.
-   Provide a way to delete saved images and associated records.
-   Avoid logging image contents or sensitive user data.
-   Add rate limiting and abuse protection to upload and processing
    endpoints.
-   Authenticate internal AI service requests.
-   Do not send user photographs to third-party AI services without a
    clear reason and appropriate disclosure.

------------------------------------------------------------------------

## 12. Testing Strategy

### Frontend tests

-   Responsive layout tests.
-   Upload validation tests.
-   Colour selection tests.
-   Preview and reset behaviour.
-   Error and loading states.
-   Accessibility checks.

### Backend tests

-   API validation.
-   Authentication and authorization.
-   Product and colour retrieval.
-   AI service communication.
-   Error handling.
-   Upload restrictions.

### AI tests

Create a representative test set containing different:

-   Skin tones.
-   Nail shapes and lengths.
-   Hand positions.
-   Lighting conditions.
-   Camera angles.
-   Image resolutions.

Evaluate:

-   Nail detection success.
-   Nail-mask boundary quality.
-   Colour leakage onto surrounding skin.
-   Preservation of highlights and texture.
-   Processing time.
-   Failure handling.

The system should clearly communicate when it cannot produce a reliable
preview.

------------------------------------------------------------------------

## 13. Development Roadmap

### Phase 1 -- Project foundation

-   [ ] Create monorepo.
-   [ ] Set up Next.js.
-   [ ] Set up Python virtual environment.
-   [ ] Create FastAPI health endpoint.
-   [ ] Confirm both services run locally.
-   [ ] Configure Git and `.gitignore`.

### Phase 2 -- UI/UX design

-   [ ] Define design system.
-   [ ] Create wireframes.
-   [ ] Design homepage.
-   [ ] Design virtual studio.
-   [ ] Design colour library.
-   [ ] Design product catalogue.
-   [ ] Design responsive layouts.

### Phase 3 -- AI proof of concept

-   [ ] Collect or identify appropriately licensed test images.
-   [ ] Evaluate hand detection.
-   [ ] Evaluate nail-specific segmentation models.
-   [ ] Create nail masks.
-   [ ] Implement solid-colour rendering.
-   [ ] Preserve texture and lighting.
-   [ ] Test on a varied image set.
-   [ ] Document limitations and accuracy.

### Phase 4 -- Frontend development

-   [ ] Implement shared layout and navigation.
-   [ ] Implement photo upload.
-   [ ] Implement colour selection.
-   [ ] Implement try-on workspace.
-   [ ] Implement preview comparison.
-   [ ] Implement save and download experience.

### Phase 5 -- Backend and database

-   [ ] Configure MongoDB.
-   [ ] Define schemas.
-   [ ] Implement product and colour APIs.
-   [ ] Implement authentication.
-   [ ] Connect Next.js to FastAPI.
-   [ ] Implement saved looks.
-   [ ] Add image storage.

### Phase 6 -- Product and shopping functionality

-   [ ] Build product catalogue.
-   [ ] Build product detail pages.
-   [ ] Connect products to colour records.
-   [ ] Implement cart.
-   [ ] Implement checkout and payment integration when ready.
-   [ ] Implement order management.

### Phase 7 -- Quality and security

-   [ ] Frontend testing.
-   [ ] Backend testing.
-   [ ] AI quality evaluation.
-   [ ] Upload security.
-   [ ] Privacy and retention controls.
-   [ ] Performance testing.
-   [ ] User acceptance testing.

### Phase 8 -- Containerization and deployment

-   [ ] Create frontend Dockerfile.
-   [ ] Create AI service Dockerfile.
-   [ ] Configure Docker Compose.
-   [ ] Configure production environment variables.
-   [ ] Deploy Next.js application.
-   [ ] Deploy Python AI service.
-   [ ] Configure cloud storage.
-   [ ] Configure domain and HTTPS.
-   [ ] Add monitoring and error reporting.

------------------------------------------------------------------------

## 14. Immediate Next Steps

The immediate goal is not to build the complete shopping website. It is
to establish the project foundation and then prove that the central
virtual try-on feature is technically achievable.

### Current first milestone

-   [ ] Create the `nail-studio` root folder.
-   [ ] Generate the Next.js application.
-   [ ] Create the Python virtual environment.
-   [ ] Install FastAPI dependencies.
-   [ ] Create `main.py`.
-   [ ] Run Next.js on port 3000.
-   [ ] Run FastAPI on port 8000.
-   [ ] Verify the health endpoint.
-   [ ] Commit the initial project structure to Git.

### First AI milestone

Once the two services are running, build a small experiment that takes
one hand photograph, identifies the nail regions, and applies one solid
colour. Evaluate the result before expanding to more colours and
designs.

------------------------------------------------------------------------

## 15. Project Working Principles

1.  Build incrementally; do not implement every feature at once.
2.  Understand each technology and architectural decision.
3.  Keep the Next.js application and Python AI service separate.
4.  Keep original photographs unchanged.
5.  Prioritize nail segmentation accuracy before advanced design
    effects.
6.  Test on varied photographs instead of relying on one successful
    example.
7.  Use Git commits for meaningful changes.
8.  Keep secrets and environment files out of Git.
9.  Use Docker when the basic local workflows are understood and stable.
10. Document technical decisions as the project evolves.

------------------------------------------------------------------------

## 16. Important Open Technical Decisions

These decisions remain open and should be resolved through
implementation and testing:

-   Which nail-segmentation model provides the best results?
-   Is fine-tuning required?
-   Which image formats and maximum dimensions should be supported?
-   Should processing be synchronous initially, or use background jobs
    for larger workloads?
-   Which cloud image-storage provider should be selected?
-   Which authentication solution is appropriate?
-   Which database hosting option should be used?
-   How should generated previews be retained and deleted?
-   What measurable quality threshold is acceptable for a nail preview?

Do not treat these as already-decided implementation details.

------------------------------------------------------------------------

## 17. Reference Documentation

-   Next.js documentation: https://nextjs.org/docs
-   Next.js installation:
    https://nextjs.org/docs/app/getting-started/installation
-   FastAPI documentation: https://fastapi.tiangolo.com/
-   MediaPipe documentation:
    https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker
-   OpenCV documentation: https://docs.opencv.org/
-   MongoDB documentation: https://www.mongodb.com/docs/
-   Mongoose documentation: https://mongoosejs.com/docs/
-   Docker documentation: https://docs.docker.com/

------------------------------------------------------------------------

**Document status:** Initial project blueprint.\
**Important:** This document records the agreed direction and proposed
implementation plan. Features, model choices, API contracts, and
deployment decisions should be updated as the project is tested and
developed.

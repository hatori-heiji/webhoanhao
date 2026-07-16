# FULL PROJECT GENERATION INSTRUCTION

## IMPORTANT

Read the ENTIRE existing project before making any changes.

DO NOT remove existing features unless they conflict with requirements.

DO NOT create placeholder implementations.

DO NOT create demo-only functionality.

Implement every feature completely.

Maintain clean architecture and production-grade code quality.

---

# PROJECT OVERVIEW

Build a complete production-ready content platform with:

* Image publishing
* Video publishing
* Story publishing
* Story chapters
* Authentication
* Role-based permissions
* Administration system
* Moderation system
* Responsive UI
* Modern animation system
* Mobile + Desktop support

---

# REQUIRED STACK

Frontend:

* HTML5
* Tailwind CSS
* JavaScript ES6+

Backend:

* Flask

Authentication:

* Clerk
* Google Sign In only

Content Storage:

* Sanity

Deployment:

* Vercel compatible

---

# ACCOUNT SYSTEM

Authentication must be handled entirely by Clerk.

Requirements:

* Sign in with Google
* Sign out
* Session persistence
* Protected routes
* Secure authentication

Each Clerk account represents exactly one user.

Each user contains:

* username
* display_name
* avatar
* role
* created_at

User can:

* change display name
* change avatar
* change password if supported by Clerk

User cannot:

* change username

---

# ROLE SYSTEM

Implement full RBAC.

Roles:

## ADMIN

Highest role.

Permissions:

* manage all users
* manage all stories
* manage all chapters
* manage all images
* manage all videos
* assign roles
* revoke roles
* ban users
* unban users
* delete users
* edit any content
* delete any content

Admin is the ONLY role allowed to assign permissions.

---

## SECURITY

Second highest role.

Permissions:

* upload content
* edit any content owned by Content Creators
* delete any content owned by Content Creators
* moderate stories
* moderate images
* moderate videos

Cannot:

* manage admins
* assign permissions
* ban users
* access admin-only controls

---

## CONTENT CREATOR

Permissions:

* upload stories
* upload chapters
* upload images
* upload videos

Can:

* edit own content
* delete own content

Cannot:

* modify other users
* modify content owned by others

---

# PERMISSION GATE SYSTEM

Every page and action must verify role permissions.

Hidden actions must not be visible.

Unauthorized routes must redirect safely.

Buttons must only appear if user has permission.

Backend must validate permissions even if frontend is bypassed.

---

# UI DESIGN

Theme:

* Extreme Anti-Slop UI
* Cute Chibi Style
* Modern SaaS
* Glassmorphism
* Soft Shadows
* Floating Cards
* Rounded Components
* Animated Interactions
* Smooth Hover Effects
* Beautiful Gradients

Requirements:

* No ugly layouts
* No generic Bootstrap appearance
* Highly polished interface
* Production-quality visuals

---

# RESPONSIVE DESIGN

Must work perfectly on:

* Mobile
* Tablet
* Desktop

Use responsive Tailwind layouts.

---

# NAVBAR

Bottom navbar on mobile.

Modern navbar on desktop.

Tabs:

## Content Creator and Security

* Home icon
* Create icon
* Profile icon

## Admin

* Home icon
* Create icon
* Profile icon
* Sword icon (Admin Panel)

---

# HOME PAGE

Home page is public.

Sections:

## Hero Banner

Display featured uploaded images.

Animated carousel.

Smooth transitions.

---

## Stories Section

Display story cards.

Each card includes:

* thumbnail
* title
* author
* description preview
* Read Now button

Cards appear in stacked-card style.

Next/Previous buttons animate cards sliding and stacking.

---

## Images Section

Display image cards.

Each card includes:

* image preview
* title
* description
* View Now button

Stacked card animation.

---

## Videos Section

Display video cards.

Each card includes:

* thumbnail
* title
* description
* View Now button

Stacked card animation.

---

# IMAGE SYSTEM

Users upload images from device.

Fields:

* title
* description
* image file
* owner
* created_at

Permissions:

Owner:

* edit
* delete

Admin:

* edit any
* delete any

Security:

* edit creator content
* delete creator content

Storage:

Store in Sanity.

---

# VIDEO SYSTEM

Users upload MP4 videos.

Fields:

* title
* description
* thumbnail
* mp4 file
* owner
* created_at

Permissions follow role system.

Store in Sanity.

---

# STORY SYSTEM

Story fields:

* title
* description
* thumbnail
* author
* created_at

Author must automatically use current account identity.

Story page contains:

* story details
* chapter list
* read interface

---

# CHAPTER SYSTEM

Chapter fields:

* title
* description
* thumbnail
* story reference
* content

Content editor:

* rich text editor
* formatted text support

Functions:

* create chapter
* edit chapter
* delete chapter
* read chapter

---

# PROFILE PAGE

Display:

* avatar
* username
* display name
* role

Allow:

* change display name
* change avatar

Disallow:

* change username

---

# CREATE PAGE

Display actions:

* Create Story
* Upload Image
* Upload Video

Each action opens dedicated page.

---

# ADMIN PANEL

Admin-only.

Features:

## User Management

* list users
* search users
* filter users
* view profiles

## Permission Management

* assign role
* remove role
* change role

## Moderation

* edit any content
* delete any content

## Account Control

* ban user
* unban user
* delete user

---

# SANITY INTEGRATION

Create complete schemas for:

* users
* stories
* chapters
* images
* videos

All content stored in Sanity.

Frontend must dynamically read Sanity data.

Redeploying Vercel must not destroy content.

---

# FLASK BACKEND

Create:

* routes
* services
* repositories
* middleware
* permission guards
* validation layer

API groups:

* auth
* users
* stories
* chapters
* images
* videos
* admin

---

# ANIMATIONS

Implement:

* navbar animations
* hover animations
* button animations
* card stacking animations
* page transitions
* loading animations
* modal animations

Smooth and performant.

---

# CODE ORGANIZATION

Use clean architecture.

Separate:

* pages
* components
* services
* utilities
* styles
* middleware

Code must be easy to maintain and scale.

---

# FINAL REQUIREMENT

Generate the entire application completely.

Do not leave TODO comments.

Do not leave placeholders.

Implement all frontend, backend, authentication, authorization, Sanity integration, Clerk integration, responsive design, animations, pages, APIs, permission checks, and content management features in full production-ready form.

# User Guide — School Feedback and Suggestion System

Site: **https://studentfeedback-beige-phi.vercel.app**

This guide is organised by what you want to do. Find your role, then follow the task. All names, emails, and numbers in the screenshots are invented test data.

| I am… | Go to |
|---|---|
| A student or teacher with a CSPC account | [Tasks 1–5](#1-create-your-account-first-time) |
| Someone who wants to stay anonymous | [Tasks 6–7](#6-submit-feedback-anonymously) |
| Department staff (IT, Guidance, Facilities, and others) | [Tasks 8–9](#8-see-the-feedback-assigned-to-your-department) |
| The administrator | [Tasks 10–13](#10-assign-new-feedback-to-a-department) |
| Institutional management | [Task 14](#14-view-reports-and-the-school-overview) |
| Having a problem | [Troubleshooting](#troubleshooting) |

---

## Registered users (students and teachers)

### 1. Create your account (first time)

**Purpose:** you get an account so you can submit feedback and follow it on your dashboard.

1. Open the site and click **Create account** in the top-right corner.
2. Type your **Full name**.
3. Type your **Email address**. It must end in `@my.cspc.edu.ph`.
4. Type a **Password** of at least 12 characters, then type it again in **Confirm password**.
5. Click **Create account**.

![Registration form filled in with invented data](img/01-register.png)

**Expected result:** the page **Verify your CSPC email** opens, and a six-digit code arrives in your CSPC inbox within a minute.

### 2. Verify your email and log in for the first time

**Purpose:** you prove the CSPC email is yours so your account becomes active.

1. Open the email from School Feedback in your CSPC inbox (check **Spam** if you do not see it).
2. On the **Verify your CSPC email** page, type the code in **Six-digit verification code**.
3. Click **Verify email**. The code works for 5 minutes. If it expired, click **Resend verification code**.
4. On the **Welcome back** page, type your **Email address** and **Password**, then click **Log in**.

![Verification page with a six-digit code entered](img/02-verify.png)

**Expected result:** your dashboard opens with **Welcome, &lt;your first name&gt;**.

### 3. Submit feedback

**Purpose:** you report a concern, suggestion, or feedback to the school and get a tracking number.

1. Click **Submit feedback** in the top menu (or **New request** on your dashboard).
2. In **Submission type**, choose **Feedback**, **Concern**, or **Suggestion**.
3. In **Category**, choose the topic, for example **Facilities**.
4. Type a short **Subject** (up to 200 characters).
5. Type the **Details** (up to 5,000 characters): what happened, where, and when.
6. Optional: under **Supporting images or documents**, click **Choose files** and add up to 5 files (PDF, PNG, JPEG, WebP, TXT, or DOCX; 8 MB each).
7. Click **Submit**.

![Submit form filled in with a concern about a broken fan](img/04-submit.png)

**Expected result:** the page **Thank you. Your feedback is in.** shows your tracking number. Click **Copy tracking number** or **Print** to keep it.

![Confirmation page with the tracking number](img/05-submitted.png)

### 4. Check the status of your submissions

**Purpose:** you see where each submission is and what staff have done.

1. Click **My dashboard** in the top menu.
2. Find your submission under **My requests**. The **Status** column shows Pending, Assigned, Under Review, In Progress, or Resolved. The page refreshes the status by itself while it is open.
3. Click **Track** (or the subject) to open the details.

![Dashboard listing one request with status Pending](img/06-user-dashboard.png)

**Expected result:** the request page shows the details you sent and a **Visible updates** list with every status change and any message from staff.

![Request page showing the Resolved status and staff updates](img/16-user-resolved.png)

### 5. Update your profile or password

**Purpose:** you keep your name and password current.

1. Click **Profile** in the top menu.
2. To change your name, edit it and click **Save profile**.
3. To change your password, type your current password and a new one of at least 12 characters, then click **Change password**.

**Expected result:** a green message confirms the change. Use the new password the next time you log in.

---

## Anonymous submitters

### 6. Submit feedback anonymously

**Purpose:** you send feedback without giving your name.

1. Make sure you are logged out, then click **Submit feedback**.
2. In **Email for confirmation and tracking**, type any email address you can read. Staff never see it.
3. Choose the **Submission type** and **Category**, and type the **Subject** and **Details**.
4. Click **Submit**.

![Anonymous submit form with an email field and no name field](img/17-anon-submit.png)

**Expected result:** the confirmation page shows **two** numbers: a tracking number and an anonymous reference number. Save both; they are also sent to the email you typed.

![Anonymous confirmation with tracking and reference numbers](img/18-anon-submitted.png)

### 7. Track a submission with its number

**Purpose:** you check the status without logging in.

1. Click **Track submission** in the top menu.
2. Type or paste your tracking number or anonymous reference number. Dashes and capital letters do not matter.
3. Click **Check status**.

![Track page showing a four-step progress bar at Resolved](img/19-track.png)

**Expected result:** a four-step bar (Received → Under review → In progress → Resolved) shows where your submission is, with the updates staff chose to share.

---

## Department staff

### 8. See the feedback assigned to your department

**Purpose:** you find the work the administrator gave your department.

1. Log in with your staff account. Your staff dashboard opens.
2. In the left menu, click **Inbox** (or **Assigned Feedback**). Use **Under Review** and **In Progress** to filter.
3. Click a subject to open it.

![Department inbox with one assigned item](img/10-dept-inbox.png)

**Expected result:** you see only feedback assigned to your department.

### 9. Update the status and report the action taken

**Purpose:** you tell the submitter and the administrator what your department is doing.

1. Open the feedback from your inbox.
2. Under **Department progress**, set **Status** to **Under Review**, optionally type a **Progress note**, and click **Save progress**.
3. When work starts, set **Status** to **In Progress**, type a note such as "Maintenance team scheduled for Wednesday," and click **Save progress**. Leave **Visible to submitter** checked if the submitter may read the note; uncheck it for a staff-only note.
4. When the work is done, type what you did in the report box and click **Submit to Admin**.

![Department progress panel with status In Progress and a note](img/11-dept-update.png)

**Expected result:** the status becomes **Awaiting Admin Review** and the item moves to **Submit for Final Review**. You cannot mark it Resolved yourself; the administrator does that.

---

## Administrator

### 10. Assign new feedback to a department

**Purpose:** you send each new submission to the office that can act on it.

1. Log in. In the left menu, click **Pending Feedback** (or **Department Assignment**).
2. Click the subject of a submission.
3. Under **Assign department**, choose the **Department**, optionally type **Assignment remarks**, and click **Assign**. Click **OK** to confirm.

![Feedback page with the Assign department panel](img/09-admin-assign.png)

**Expected result:** the status changes to **Assigned**, and the item appears in that department's inbox.

### 11. Review a department's report and resolve it

**Purpose:** you check the department's work and close the feedback, or send it back.

1. In the left menu, click **Admin Review**.
2. Open a submission with status **Awaiting Admin Review** and read the report in **Activity**.
3. Under **Review department report**, type a final response for the submitter.
4. Click **Approve & Resolve**, or click **Return for Further Action** if more work is needed.

![Review department report panel with a final response](img/13-admin-resolve.png)

**Expected result:** Approve sets the status to **Resolved** and notifies the submitter. Return sets **Returned for Further Action** and puts the item back in the department's inbox.

### 12. Create a staff account

**Purpose:** you give a staff member access to their department inbox.

1. In the left menu, click **Staff Accounts**.
2. Under **New Account**, type the **Full name**, **Email address**, and a **Temporary password** (at least 12 characters).
3. Choose the **Role** and, for department staff, the **Department**.
4. Click **Create account**, then give the person the temporary password privately and ask them to change it.

![Accounts page with the account list and the New Account form](img/14-staff-accounts.png)

**Expected result:** the new account appears at the top of **Current Accounts** and can log in immediately.

### 13. Change, deactivate, or reactivate an account

**Purpose:** you change someone's role or department, or stop an account from logging in.

1. In **Staff Accounts**, find the person under **Current Accounts**.
2. Click **Edit** to change the name, role, or department, then save. A registered user must have verified their email before you can give them a staff role.
3. Click **Deactivate** to block login (click **OK** to confirm), or **Activate** to allow it again.

**Expected result:** the list shows the new role or status. Deactivated accounts cannot sign in, but their submissions stay.

---

## Institutional management

### 14. View reports and the school overview

**Purpose:** you see how feedback is handled across all departments.

1. Log in. In the left menu, click **School overview** to see every submission across departments.
2. Click **Reports** for totals by status, category, and department.

![Reports and analytics page](img/15-reports.png)

**Expected result:** the current totals for the whole school. Administrators see the same page under **Reports and Analytics**.

---

## Troubleshooting

| What you see | Why | What to do |
|---|---|---|
| "Registration is restricted to official CSPC institutional email accounts" | Your email does not end in `@my.cspc.edu.ph` | Use your CSPC email |
| "We could not send the verification code, so your account was not created" | The site could not send email at that moment | Wait a few minutes and register again. If it keeps happening, tell the administrator |
| No code arrives | The email is in Spam, or it is delayed | Check **Spam**; after the timer ends, click **Resend verification code** |
| "Verify your CSPC email address before signing in" | You registered but did not enter the code | Click **Enter your email verification code** under the login form |
| "Invalid email or password." | A typo, or Caps Lock is on | Type carefully; ask the administrator to reset your password if you forgot it |
| "Your account has been temporarily locked…" | 10 wrong passwords in a row | Wait 10 minutes, then try again |
| "Request not found" or "Access denied" | The link is for someone else's record or another role | Open your own items from your dashboard or inbox |
| "Invalid attachment" | Wrong file type, more than 5 files, or a file over 8 MB | Use PDF, PNG, JPEG, WebP, TXT, or DOCX; send at most 5 files of 8 MB each |
| The first page takes several seconds | The site was idle and is waking up | Wait a moment and reload once |
| You are sent back to the login page | Your session ended after 2 hours of inactivity | Log in again |
| "Something went wrong" | A temporary server or database problem | Try again in a minute; if it continues, tell the administrator the time it happened |

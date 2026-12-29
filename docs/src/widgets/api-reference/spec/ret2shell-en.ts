import type {
  ApiBehaviorSpec,
  ApiEndpointGroupSpec,
  ApiErrorSpec,
  ApiFieldSpec,
  MiddlewareCategorySpec,
} from "../types";

const field = (
  name: string,
  type: string,
  description: string,
  options: Partial<ApiFieldSpec> = {},
): ApiFieldSpec => ({ name, type, description, ...options });

const normalizeStatus = (value: string | number | number[]) => {
  if (Array.isArray(value)) {
    return { status: value.length === 1 ? value[0] : value };
  }
  if (typeof value === "number") {
    return { status: value };
  }

  const matches = value.match(/\b\d{3}\b/g)?.map(Number) ?? [];
  if (matches.length === 0) {
    return { label: value };
  }

  return {
    status: matches.length === 1 ? matches[0] : matches,
  };
};

const normalizeErrorStatus = (value: string | number | number[]) => {
  if (Array.isArray(value)) {
    return value.length === 1 ? value[0] : value;
  }
  if (typeof value === "number") {
    return value;
  }

  const matches = value.match(/\b\d{3}\b/g)?.map(Number) ?? [];
  return matches.length <= 1 ? (matches[0] ?? 500) : matches;
};

const json = (
  label: string | number | number[],
  description: string,
  fields: ApiFieldSpec[] = [],
  example?: string,
) => ({ ...normalizeStatus(label), description, fields, example });

const block = (
  label: string | number | number[],
  description: string,
  example?: string,
) => ({
  ...normalizeStatus(label),
  description,
  example,
});

const err = (
  status: string | number | number[],
  title: string,
  description: string,
  body?: string,
): ApiErrorSpec => ({
  status: normalizeErrorStatus(status),
  title,
  description,
  body,
});

const emptyOk = (description: string) => block("200 OK", description);

const publicAccess: ApiBehaviorSpec = {
  name: "Public",
  description:
    "No login is required; any deeper gate is enforced inside the handler.",
};

const guestAware: ApiBehaviorSpec = {
  name: "Guest-aware",
  description:
    "The route itself is open, but the caller identity changes filtering and desensitization.",
};

const basic: ApiBehaviorSpec = {
  name: "Basic",
  description: "A logged-in user is required.",
};

const verified: ApiBehaviorSpec = {
  name: "Verified",
  description: "The caller must be logged in and already email-verified.",
};

const basicVerified: ApiBehaviorSpec = {
  name: "Basic + Verified",
  description: "Both the login and email-verification checks must pass.",
};

const permissionUser: ApiBehaviorSpec = {
  name: "Permission::User",
  description: "Requires platform-level user-management permission.",
};

const permissionBulletin: ApiBehaviorSpec = {
  name: "Permission::Bulletin",
  description: "Requires bulletin-management permission.",
};

const permissionCalendar: ApiBehaviorSpec = {
  name: "Permission::Calendar",
  description: "Requires calendar-management permission.",
};

const permissionDevOps: ApiBehaviorSpec = {
  name: "Permission::DevOps",
  description: "Requires platform operations permission.",
};

const permissionWiki: ApiBehaviorSpec = {
  name: "Permission::Wiki",
  description: "Requires Wiki-management permission.",
};

const permissionGame: ApiBehaviorSpec = {
  name: "Permission::Game",
  description:
    "Requires game-management permission for protected resources such as registries.",
};

const permissionHost: ApiBehaviorSpec = {
  name: "Permission::Host",
  description: "Requires the ability to create and manage games.",
};

const permissionStatistics: ApiBehaviorSpec = {
  name: "Permission::Statistics",
  description: "Requires platform statistics and log access permission.",
};

const statisticsOrDevOps: ApiBehaviorSpec = {
  name: "Statistics | DevOps",
  description:
    "Either `Permission::Statistics` or `Permission::DevOps` is accepted.",
};

const instituteToken: ApiBehaviorSpec = {
  name: "Institute Token",
  description:
    "The effective identity comes from the raw original bearer token, not from a normal user session.",
};

const internalHookAuth: ApiBehaviorSpec = {
  name: "Internal Hook Auth",
  description:
    "The request must come from localhost and match one-time `session` and `auth` cache entries.",
};

const gameAccess: ApiBehaviorSpec = {
  name: "game_access_required",
  description:
    "After the game is loaded, the caller must be allowed to enter the game context.",
};

const challengeAccess: ApiBehaviorSpec = {
  name: "challenge_access_required",
  description:
    "Adds challenge visibility, release, and team-state checks on top of game access.",
};

const gameAdmin: ApiBehaviorSpec = {
  name: "game_admin_required",
  description:
    "The caller must hold `Permission::Game` and also be listed as an admin of that game.",
};

const prepareUserInfo: ApiBehaviorSpec = {
  name: "prepare_user_info",
  description:
    "Loads the current token owner into the request context for direct handler use.",
};

const prepareInstitute: ApiBehaviorSpec = {
  name: "prepare_data!(institute)",
  description:
    "Loads the institute entity from the path parameter and records it in tracing context.",
};

const prepareUser: ApiBehaviorSpec = {
  name: "prepare_data!(user)",
  description:
    "Loads the target user entity from the path parameter and records it in tracing context.",
};

const prepareGame: ApiBehaviorSpec = {
  name: "prepare_data!(game)",
  description:
    "Loads the game entity from the path parameter and records it in tracing context.",
};

const prepareTeamInfo: ApiBehaviorSpec = {
  name: "prepare_team_info",
  description:
    "Resolves the current caller team context inside the game; the result may be empty.",
};

const prepareChallenge: ApiBehaviorSpec = {
  name: "prepare_data!(challenge)",
  description:
    "Loads the challenge entity from the path parameter and records it in tracing context.",
};

const prepareTeam: ApiBehaviorSpec = {
  name: "prepare_data!(team)",
  description:
    "Loads the target team entity from the path parameter and records it in tracing context.",
};

const prepareNotification: ApiBehaviorSpec = {
  name: "prepare_data!(notification)",
  description:
    "Loads the notification entity from the path parameter and records it in tracing context.",
};

const prepareAudit: ApiBehaviorSpec = {
  name: "prepare_data!(audit)",
  description:
    "Loads the audit entity from the path parameter and records it in tracing context.",
};

export const enMiddlewareCategories: MiddlewareCategorySpec[] = [
  {
    title: "Auth And Permissions",
    description:
      "These definitions are reused in the Authentication section of endpoint cards.",
    items: [
      publicAccess,
      guestAware,
      basic,
      verified,
      basicVerified,
      permissionUser,
      permissionBulletin,
      permissionCalendar,
      permissionWiki,
      permissionGame,
      permissionHost,
      permissionDevOps,
      permissionStatistics,
      statisticsOrDevOps,
      instituteToken,
      gameAccess,
      challengeAccess,
      gameAdmin,
      internalHookAuth,
    ],
  },
  {
    title: "Data Preparation",
    description:
      "These middlewares turn path params or caller context into ready-to-use entities.",
    items: [
      prepareUserInfo,
      prepareInstitute,
      prepareUser,
      prepareGame,
      prepareTeamInfo,
      prepareChallenge,
      prepareTeam,
      prepareNotification,
      prepareAudit,
    ],
  },
];

export const enAccountGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Pairing Codes And Profile",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/account/code",
        summary: "Read the current short-lived account pairing code.",
        auth: [verified],
        responses: [
          json(
            "200 OK",
            "Returns `null` when absent, otherwise the code object.",
            [
              field("code", "u64", "The short-lived pairing code.", {
                required: true,
              }),
              field("generate_at", "timestamp", "Generation time.", {
                required: true,
              }),
            ],
            '{"code":123456,"generate_at":1711987200}',
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified",
            "The caller must be logged in and verified.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/code",
        summary:
          "Generate or replace the current short-lived account pairing code.",
        auth: [verified],
        responses: [
          json(
            "200 OK",
            "Returns the new code object.",
            [
              field("code", "u64", "The short-lived pairing code.", {
                required: true,
              }),
              field("generate_at", "timestamp", "Generation time.", {
                required: true,
              }),
            ],
            '{"code":654321,"generate_at":1711987200}',
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified",
            "The caller must be logged in and verified.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/account/profile",
        summary: "Return the current user profile.",
        auth: [basic],
        data: [prepareUserInfo],
        responses: [
          json("200 OK", "Returns the current user model.", [
            field("id", "i64", "User ID."),
            field("account", "string", "Login account."),
            field("nickname", "string", "Nickname."),
            field("email", "string?", "Email address.", { required: false }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic",
            "The caller must be logged in and the current user must load successfully.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/account/profile",
        summary: "Update public profile fields for the current user.",
        auth: [basic],
        data: [prepareUserInfo],
        body: [
          json("application/json", "Only profile-related fields are applied.", [
            field("nickname", "string", "New nickname."),
            field("email", "string", "New email."),
            field("avatar", "string?", "Avatar URL.", { required: false }),
            field("description", "string?", "Profile description.", {
              required: false,
            }),
          ]),
        ],
        responses: [
          emptyOk(
            "Empty response; the profile is updated and email verification may restart if needed.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic",
            "The caller must be logged in and the current user must load successfully.",
          ),
          err(
            "400",
            "Missing email",
            "A required email value was not present in the payload.",
          ),
          err(
            "409",
            "Email conflict",
            "The new email is already used by another account.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/account/profile",
        summary: "Delete the current user account.",
        auth: [basic],
        data: [prepareUserInfo],
        body: [
          json(
            "application/json",
            "Account deletion requires captcha validation.",
            [
              field("captcha_id", "string", "Captcha ID."),
              field("captcha_answer", "string", "Captcha answer."),
            ],
          ),
        ],
        responses: [
          emptyOk(
            "Empty response; the account and its active tokens are removed.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic or captcha failure",
            "The caller must be logged in and the captcha must pass.",
          ),
          err(
            "410",
            "Captcha expired",
            "The captcha record is no longer available.",
          ),
          err(
            "403",
            "Deletion precondition failed",
            "Examples include the only user or a user still attached to an active unarchived game.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/account/query",
        summary:
          "Consume a one-time pairing code and return the matching user.",
        auth: [publicAccess],
        query: [
          field("code", "u64", "One-time pairing code.", { required: true }),
        ],
        responses: [
          json(
            "200 OK",
            "Returns the user extended model referenced by the code.",
            [
              field("id", "i64", "User ID."),
              field("account", "string", "Account."),
              field("nickname", "string", "Nickname."),
              field("institute_name", "string?", "Institute name.", {
                required: false,
              }),
            ],
          ),
        ],
        errors: [
          err(
            "404",
            "Code not found",
            "The cache no longer contains the pairing code, or the referenced user is gone.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/query",
        summary:
          "Bind the user referenced by a pairing code to the current institute token.",
        auth: [instituteToken],
        query: [
          field("code", "u64", "One-time pairing code.", { required: true }),
        ],
        responses: [
          json(
            "200 OK / 208 Already Reported",
            "Returns the updated user; `208` means it was already bound to the same institute.",
            [
              field("id", "i64", "User ID."),
              field("institute_id", "i64?", "Bound institute ID.", {
                required: false,
              }),
              field("institute_name", "string?", "Bound institute name.", {
                required: false,
              }),
            ],
          ),
        ],
        errors: [
          err(
            "403",
            "Invalid institute identity",
            "The original raw token is missing or cannot be resolved to an institute.",
          ),
          err(
            "404",
            "Code not found",
            "The code is gone or the referenced user no longer exists.",
          ),
          err(
            "409",
            "Institute conflict",
            "The account is already bound to another institute.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/account/query",
        summary:
          "Unbind the user referenced by a pairing code from the current institute token.",
        auth: [instituteToken],
        query: [
          field("code", "u64", "One-time pairing code.", { required: true }),
        ],
        responses: [
          json("200 OK", "Returns the updated user after unbinding.", [
            field("id", "i64", "User ID."),
            field("institute_id", "null", "The institute binding is removed."),
          ]),
        ],
        errors: [
          err(
            "403",
            "Invalid institute identity",
            "The original raw token is missing or cannot be resolved to an institute.",
          ),
          err(
            "403",
            "Institute mismatch",
            "The account belongs to another institute and cannot be unbound by the current token.",
          ),
          err(
            "404",
            "Code not found",
            "The code is gone or the referenced user no longer exists.",
          ),
        ],
      },
    ],
  },
  {
    title: "Verification And Password",
    items: [
      {
        method: "PATCH",
        uri: "${API_BASE}/account/verify",
        summary: "Resend the current user verification email.",
        auth: [basic],
        data: [prepareUserInfo],
        responses: [
          emptyOk("Empty response; a new verification email is queued."),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic",
            "The caller must be logged in and the current user must load successfully.",
          ),
          err("409", "Already verified", "The account already has `Verified`."),
          err(
            "404",
            "Email missing",
            "The account has no email address to verify.",
          ),
          err(
            "429",
            "Email throttled",
            "The email send frequency limit was exceeded.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/verify",
        summary: "Consume an email token and grant the `Verified` permission.",
        auth: [publicAccess],
        body: [
          json("application/json", "Email verification payload.", [
            field("email", "string", "Target email address."),
            field("token", "string", "Verification token from the email."),
          ]),
        ],
        responses: [
          emptyOk(
            "Empty response; old tokens are revoked and the new verified session is renewed.",
          ),
        ],
        errors: [
          err(
            "404",
            "Token not found",
            "The verification token is gone, or the related account no longer exists.",
          ),
          err(
            "400",
            "Email mismatch",
            "The token is bound to a different email address.",
          ),
          err("409", "Already verified", "The user already has `Verified`."),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/account/password",
        summary:
          "Change the current password after validating the old password.",
        auth: [basic],
        body: [
          json("application/json", "Password-change payload.", [
            field("old_password", "string", "Current password."),
            field("new_password", "string", "New password."),
          ]),
        ],
        responses: [
          emptyOk("Empty response; all previous sessions are revoked."),
        ],
        errors: [
          err("401 / 403", "Basic", "The caller must be logged in."),
          err("404", "User missing", "The token owner no longer exists."),
          err(
            "403",
            "Wrong old password",
            "The current password check failed.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/forgot",
        summary: "Start the password-reset email flow.",
        auth: [publicAccess],
        body: [
          json("application/json", "Only the email and captcha are required.", [
            field("email", "string", "Target account email."),
            field("captcha_id", "string", "Captcha ID."),
            field("captcha_answer", "string", "Captcha answer."),
          ]),
        ],
        responses: [
          emptyOk(
            "Empty response; the handler does not reveal whether the account exists.",
          ),
        ],
        errors: [
          err(
            "410",
            "Captcha expired",
            "The captcha record is no longer available.",
          ),
          err("403", "Captcha invalid", "The captcha answer is wrong."),
          err(
            "429",
            "Email throttled",
            "The email send frequency limit was exceeded.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/reset",
        summary: "Reset the password with an email token and captcha.",
        auth: [publicAccess],
        body: [
          json("application/json", "Password-reset payload.", [
            field("email", "string", "Email address."),
            field("password", "string", "New password."),
            field("token", "string", "Reset token."),
            field("captcha_id", "string", "Captcha ID."),
            field("captcha_answer", "string", "Captcha answer."),
          ]),
        ],
        responses: [
          emptyOk("Empty response; all previous sessions are revoked."),
        ],
        errors: [
          err(
            "410",
            "Captcha expired",
            "The captcha record is no longer available.",
          ),
          err("403", "Captcha invalid", "The captcha answer is wrong."),
          err(
            "404",
            "Token or user missing",
            "The reset token is gone, or the related user no longer exists.",
          ),
          err(
            "400",
            "Email mismatch",
            "The token is bound to a different email address.",
          ),
        ],
      },
    ],
  },
  {
    title: "Login And Session",
    items: [
      {
        method: "POST",
        uri: "${API_BASE}/account/login",
        summary:
          "Login with account-or-email plus password and mint a new session token.",
        auth: [publicAccess],
        body: [
          json(
            "application/json",
            "Login payload.",
            [
              field("account", "string", "Account or email."),
              field("password", "string", "Password."),
              field("captcha_id", "string", "Captcha ID."),
              field("captcha_answer", "string", "Captcha answer."),
            ],
            '{"account":"alice","password":"***","captcha_id":"pow-1","captcha_answer":"..."}',
          ),
        ],
        responses: [
          block(
            "200 OK",
            "Empty response; the new session is returned via the `Set-Token` response header.",
          ),
        ],
        errors: [
          err(
            "409",
            "Already logged in",
            "The caller already has a valid session.",
          ),
          err(
            "410 / 403",
            "Captcha failure",
            "The captcha is expired or invalid.",
          ),
          err(
            "403",
            "Credentials rejected",
            "The account is banned, or the password check failed.",
          ),
          err(
            "429",
            "Frozen login window",
            "The account is currently inside a temporary login freeze window.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/register",
        summary: "Create a new local account and log it in immediately.",
        auth: [publicAccess],
        body: [
          json("application/json", "Registration payload.", [
            field("account", "string", "Login account."),
            field("nickname", "string", "Nickname."),
            field("email", "string", "Email address."),
            field("password", "string", "Password."),
            field("captcha_id", "string", "Captcha ID."),
            field("captcha_answer", "string", "Captcha answer."),
          ]),
        ],
        responses: [
          block(
            "200 OK",
            "Empty response; a session token is issued and a verification email may be queued.",
          ),
        ],
        errors: [
          err(
            "410 / 403",
            "Captcha failure",
            "The captcha is expired or invalid.",
          ),
          err(
            "409",
            "Account conflict",
            "The account or email already exists.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/logout",
        summary: "Invalidate the current session token.",
        auth: [basic],
        responses: [
          emptyOk("Empty response; the current token is revoked immediately."),
        ],
        errors: [err("401 / 403", "Basic", "The caller must be logged in.")],
      },
    ],
  },
];

export const enAccountCaptchaGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Captcha Generation And Validation",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/account/captcha/",
        summary: "Generate a browser-facing captcha challenge.",
        auth: [publicAccess],
        responses: [
          json("200 OK", "Returns the desensitized captcha object.", [
            field("id", "string", "Captcha ID."),
            field("validator", "string", "Validator type."),
            field("challenge", "object", "Frontend-visible challenge data."),
          ]),
        ],
        errors: [
          err(
            "500",
            "Config or generation failure",
            "The captcha config is missing, or generation / caching failed.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/account/captcha/cli",
        summary: "Generate a CLI / PoW captcha challenge.",
        auth: [publicAccess],
        responses: [
          json("200 OK", "Returns the desensitized PoW captcha object.", [
            field("id", "string", "Captcha ID."),
            field("challenge", "object", "PoW challenge data."),
          ]),
        ],
        errors: [
          err(
            "500",
            "Generation failure",
            "Captcha generation or caching failed.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/captcha/",
        summary: "Explicitly validate a captcha answer in a DevOps flow.",
        auth: [permissionDevOps],
        body: [
          json("application/json", "Captcha validation payload.", [
            field("id", "string", "Captcha ID."),
            field("answer", "string", "Captcha answer."),
          ]),
        ],
        responses: [emptyOk("Empty response; captcha validation succeeded.")],
        errors: [
          err("401 / 403", "DevOps", "The caller must hold DevOps permission."),
          err(
            "410",
            "Captcha expired",
            "The captcha record is no longer available.",
          ),
          err("403", "Captcha invalid", "The answer is wrong."),
        ],
      },
    ],
  },
];

export const enAccountInstituteGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Institute Management",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/account/institute/",
        summary:
          "List institutes; admins see full rows and other callers see desensitized rows.",
        auth: [publicAccess],
        responses: [
          json("200 OK", "Returns the institute array.", [
            field("id", "i64", "Institute ID."),
            field("name", "string", "Institute name."),
          ]),
        ],
        errors: [err("500", "Query failure", "A database read failed.")],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/institute/",
        summary: "Create an institute record.",
        auth: [permissionUser],
        body: [
          json("application/json", "Institute model.", [
            field("name", "string", "Institute name."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created institute model.", [
            field("id", "i64", "Institute ID."),
            field("name", "string", "Institute name."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User",
            "The caller must hold user-management permission.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/account/institute/{institute}",
        summary: "Read one institute.",
        auth: [permissionUser],
        data: [prepareInstitute],
        responses: [
          json("200 OK", "Returns the institute model.", [
            field("id", "i64", "Institute ID."),
            field("name", "string", "Institute name."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User",
            "The caller must hold user-management permission.",
          ),
          err(
            "404 / 412",
            "Institute missing",
            "The path parameter is invalid or the institute does not exist.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/account/institute/{institute}",
        summary: "Update one institute.",
        auth: [permissionUser],
        data: [prepareInstitute],
        body: [
          json("application/json", "Institute model.", [
            field("name", "string", "Institute name."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated institute model.", [
            field("id", "i64", "Institute ID."),
            field("name", "string", "Institute name."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User",
            "The caller must hold user-management permission.",
          ),
          err(
            "404 / 412",
            "Institute missing",
            "The path parameter is invalid or the institute does not exist.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/account/institute/{institute}",
        summary: "Delete one institute.",
        auth: [permissionUser],
        data: [prepareInstitute],
        responses: [emptyOk("Empty response; the institute is deleted.")],
        errors: [
          err(
            "401 / 403",
            "User",
            "The caller must hold user-management permission.",
          ),
          err(
            "404 / 412",
            "Institute missing",
            "The path parameter is invalid or the institute does not exist.",
          ),
        ],
      },
    ],
  },
];

export const enAccountOauthGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Provider Management",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/account/oauth/provider",
        summary: "List publicly visible OAuth providers.",
        auth: [publicAccess],
        responses: [
          json(
            "200 OK",
            "Returns the provider array with scripts desensitized.",
            [
              field("provider", "string", "Provider key."),
              field("name", "string", "Display name."),
            ],
          ),
        ],
        errors: [err("500", "Query failure", "A database read failed.")],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/oauth/provider",
        summary: "Create a new OAuth provider definition.",
        auth: [permissionUser, verified],
        data: [prepareUserInfo],
        body: [
          json("application/json", "Full provider model.", [
            field("provider", "string", "Provider key."),
            field("name", "string", "Display name."),
            field("script", "string", "OAuth script."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the provider and the lint result.", [
            field("item", "object", "Created provider."),
            field("lint", "string?", "Script lint error text.", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User + Verified",
            "The caller must be verified and hold user-management permission.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/account/oauth/provider/{service}",
        summary: "Read one provider and its lint result.",
        auth: [permissionUser, verified],
        data: [prepareUserInfo],
        responses: [
          json("200 OK", "Returns the provider and the lint result.", [
            field("item", "object", "Provider model."),
            field("lint", "string?", "Script lint error text.", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User + Verified",
            "The caller must be verified and hold user-management permission.",
          ),
          err("404", "Provider missing", "The provider does not exist."),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/account/oauth/provider/{service}",
        summary:
          "Update one provider and invalidate its cached compiled script.",
        auth: [permissionUser, verified],
        data: [prepareUserInfo],
        body: [
          json("application/json", "Full provider model.", [
            field("provider", "string", "Provider key."),
            field("script", "string", "Updated OAuth script."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated provider and the lint result.", [
            field("item", "object", "Updated provider model."),
            field("lint", "string?", "Script lint error text.", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User + Verified",
            "The caller must be verified and hold user-management permission.",
          ),
          err("404", "Provider missing", "The provider does not exist."),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/account/oauth/provider/{service}",
        summary: "Delete one provider.",
        auth: [permissionUser, verified],
        data: [prepareUserInfo],
        responses: [emptyOk("Empty response; the provider is deleted.")],
        errors: [
          err(
            "401 / 403",
            "User + Verified",
            "The caller must be verified and hold user-management permission.",
          ),
          err("404", "Provider missing", "The provider does not exist."),
        ],
      },
    ],
  },
  {
    title: "Binding, Login, And Registration",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/account/oauth/bind",
        summary: "List OAuth identities already bound to the current user.",
        auth: [verified],
        data: [prepareUserInfo],
        responses: [
          json("200 OK", "Returns the current user's OAuth bindings.", [
            field("id", "i64", "Binding ID."),
            field("provider", "string", "Provider key."),
            field("auth_key", "string", "Provider-side identity key."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Verified",
            "The caller must be logged in and verified.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/oauth/bind",
        summary: "Bind the current logged-in user to one OAuth identity.",
        auth: [verified],
        data: [prepareUserInfo],
        query: [
          field("service", "string", "Provider key.", { required: true }),
          field(
            "...provider callback params",
            "query",
            "Provider-specific callback parameters defined by the OAuth script.",
          ),
        ],
        responses: [
          emptyOk("Empty response; the OAuth identity is now bound."),
        ],
        errors: [
          err(
            "401 / 403",
            "Verified",
            "The caller must be logged in and verified.",
          ),
          err("400", "Missing service", "No provider key was supplied."),
          err(
            "404",
            "Provider or auth_key missing",
            "The provider does not exist, or the OAuth result does not contain `auth_key`.",
          ),
          err(
            "409",
            "Already bound",
            "The same OAuth identity is already bound to another account.",
          ),
          err(
            "429",
            "Too many attempts",
            "Bind or unbind calls exceeded the short throttle window.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/account/oauth/bind",
        summary: "Unbind one OAuth identity from the current user.",
        auth: [verified],
        data: [prepareUserInfo],
        query: [field("id", "i64", "Binding record ID.", { required: true })],
        responses: [emptyOk("Empty response; the binding is removed.")],
        errors: [
          err(
            "401 / 403",
            "Verified",
            "The caller must be logged in and verified.",
          ),
          err(
            "404",
            "Binding missing",
            "The target OAuth binding does not exist.",
          ),
          err(
            "403",
            "Unbind rejected",
            "The binding does not belong to the caller, or the account is institute-linked and still participates in active game context.",
          ),
          err(
            "429",
            "Too many attempts",
            "Bind or unbind calls exceeded the short throttle window.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/oauth/login",
        summary:
          "Exchange provider callback params for a session, or return a temporary registration token.",
        auth: [publicAccess],
        query: [
          field("service", "string", "Provider key.", { required: true }),
          field(
            "...provider callback params",
            "query",
            "Provider-specific callback parameters.",
          ),
        ],
        responses: [
          json(
            "200 OK",
            "When the OAuth identity is already linked, returns an empty object and sets the session token.",
            [
              field("token", "null", "No temporary token is needed."),
              field("data", "null", "No extra registration data is needed."),
            ],
            '{"token":null,"data":null}',
          ),
          json(
            "201 Created",
            "When the OAuth identity is not linked yet, returns a temporary token plus raw provider data.",
            [
              field(
                "token",
                "string",
                "Temporary token for follow-up registration.",
              ),
              field("data", "object", "Raw provider result payload."),
            ],
            '{"token":"temp-token","data":{"auth_key":"oauth-user"}}',
          ),
        ],
        errors: [
          err("400", "Missing service", "No provider key was supplied."),
          err(
            "404",
            "Provider or user missing",
            "The provider does not exist, or the linked user no longer exists.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/oauth/register",
        summary:
          "Turn a temporary OAuth token into a local account and bind it immediately.",
        auth: [publicAccess],
        body: [
          json("application/json", "OAuth completion payload.", [
            field("token", "string", "Temporary OAuth token."),
            field("account", "string", "Login account."),
            field("nickname", "string", "Nickname."),
            field("email", "string", "Email address."),
            field("password", "string", "Password."),
            field("captcha_id", "string", "Captcha ID."),
            field("captcha_answer", "string", "Captcha answer."),
          ]),
        ],
        responses: [
          block(
            "200 OK",
            "Empty response; the local account is created, bound, and logged in.",
          ),
        ],
        errors: [
          err(
            "410 / 403",
            "Captcha failure",
            "The captcha is expired or invalid.",
          ),
          err(
            "404",
            "Temporary token missing",
            "The temporary OAuth token is gone.",
          ),
          err(
            "409",
            "Account conflict",
            "The account or email already exists.",
          ),
        ],
      },
    ],
  },
];

export const enBulletinGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Bulletin List And Content",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/bulletin/",
        summary: "List bulletins with pagination.",
        auth: [publicAccess],
        query: [
          field("page", "u64?", "Page number.", { required: false }),
          field("page_size", "u64?", "Page size.", { required: false }),
        ],
        responses: [
          json("200 OK", "Returns the paged result tuple.", [
            field("0", "article[]", "Current page of bulletins."),
            field("1", "u64", "Total count."),
          ]),
        ],
        errors: [
          err("400", "Invalid query", "Pagination parameters failed to parse."),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/bulletin/{article}",
        summary: "Read one bulletin article.",
        auth: [publicAccess],
        responses: [
          json("200 OK", "Returns the bulletin extended model.", [
            field("id", "i64", "Bulletin ID."),
            field("title", "string", "Title."),
            field("content", "string", "Body."),
          ]),
        ],
        errors: [
          err(
            "404",
            "Bulletin missing",
            "The article does not exist, or its `access_policy` is not Bulletin.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/bulletin/",
        summary: "Create a bulletin article.",
        auth: [permissionBulletin],
        body: [
          json("application/json", "Bulletin article model.", [
            field("title", "string", "Title."),
            field("content", "string", "Body."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created bulletin model.", [
            field("id", "i64", "Bulletin ID."),
            field("title", "string", "Title."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Bulletin",
            "The caller must hold bulletin-management permission.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/bulletin/{article}",
        summary: "Update a bulletin article.",
        auth: [permissionBulletin],
        body: [
          json("application/json", "Bulletin article model.", [
            field("title", "string", "Title."),
            field("content", "string", "Body."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated bulletin model.", [
            field("id", "i64", "Bulletin ID."),
            field("title", "string", "Title."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Bulletin",
            "The caller must hold bulletin-management permission.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/bulletin/{article}",
        summary: "Delete a bulletin article.",
        auth: [permissionBulletin],
        responses: [emptyOk("Empty response; the bulletin is deleted.")],
        errors: [
          err(
            "401 / 403",
            "Bulletin",
            "The caller must hold bulletin-management permission.",
          ),
        ],
      },
    ],
  },
];

export const enCalendarGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Calendar Events",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/calendar/",
        summary: "Query calendar events in a time range.",
        auth: [publicAccess],
        query: [
          field("start_time", "timestamp", "Start of the query window."),
          field("end_time", "timestamp", "End of the query window."),
        ],
        responses: [
          json("200 OK", "Returns the matching calendar event array.", [
            field("id", "i64", "Event ID."),
            field("name", "string", "Event name."),
          ]),
        ],
        errors: [
          err(
            "400",
            "Invalid query",
            "Timestamp query parameters failed to parse.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/calendar/{calendar}",
        summary: "Read one calendar event.",
        auth: [publicAccess],
        responses: [
          json("200 OK", "Returns the event extended model.", [
            field("id", "i64", "Event ID."),
            field("name", "string", "Event name."),
            field("intro", "string?", "Summary text.", { required: false }),
          ]),
        ],
        errors: [
          err("404", "Event missing", "The calendar event does not exist."),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/calendar/",
        summary: "Create a calendar event.",
        auth: [permissionCalendar],
        body: [
          json("application/json", "Calendar event model.", [
            field("name", "string", "Event name."),
            field("start_at", "timestamp", "Start time."),
            field("end_at", "timestamp", "End time."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created calendar model.", [
            field("id", "i64", "Event ID."),
            field("reporter_id", "i64?", "Reporter user ID.", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Calendar",
            "The caller must hold calendar-management permission.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/calendar/{calendar}",
        summary: "Update a calendar event.",
        auth: [permissionCalendar],
        body: [
          json("application/json", "Calendar event model.", [
            field("name", "string", "Event name."),
            field("start_at", "timestamp", "Start time."),
            field("end_at", "timestamp", "End time."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated calendar model.", [
            field("id", "i64", "Event ID."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Calendar",
            "The caller must hold calendar-management permission.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/calendar/{calendar}",
        summary: "Delete a calendar event.",
        auth: [permissionCalendar],
        responses: [emptyOk("Empty response; the event is deleted.")],
        errors: [
          err(
            "401 / 403",
            "Calendar",
            "The caller must hold calendar-management permission.",
          ),
        ],
      },
    ],
  },
];

export const enClusterGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Default Cluster Configuration",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/cluster/config",
        summary: "Read the cluster config or state snapshot.",
        auth: [basicVerified, permissionDevOps],
        responses: [
          json("200 OK", "Returns the cluster config object.", [
            field("...", "object", "Cluster backend config content."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "DevOps",
            "The caller must be verified and hold DevOps permission.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/cluster/node",
        summary: "Read the known cluster node list.",
        auth: [basicVerified, permissionDevOps],
        responses: [
          json("200 OK", "Returns the node array.", [
            field("...", "node[]", "Node model array."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "DevOps",
            "The caller must be verified and hold DevOps permission.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/cluster/node-selector",
        summary: "Set the platform-wide default node selector.",
        auth: [basicVerified, permissionDevOps],
        body: [
          json("application/json", "Node-selector payload.", [
            field("node_selector", "string", "Selector used for scheduling."),
          ]),
        ],
        responses: [
          emptyOk("Empty response; the default node selector is updated."),
        ],
        errors: [
          err(
            "401 / 403",
            "DevOps",
            "The caller must be verified and hold DevOps permission.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/cluster/node-selector",
        summary: "Clear the platform-wide default node selector.",
        auth: [basicVerified, permissionDevOps],
        responses: [
          emptyOk("Empty response; the default node selector is cleared."),
        ],
        errors: [
          err(
            "401 / 403",
            "DevOps",
            "The caller must be verified and hold DevOps permission.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/cluster/traffic",
        summary: "Save and lint the platform-wide default traffic script.",
        auth: [basicVerified, permissionDevOps],
        body: [
          json("application/json", "Traffic-script payload.", [
            field("traffic", "string", "Traffic mapping script."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the lint result.", [
            field("lint", "DiagnosticMarker[]", "Script lint result."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "DevOps",
            "The caller must be verified and hold DevOps permission.",
          ),
          err(
            "404",
            "Traffic mapper missing",
            "The current environment does not have an enabled traffic mapper.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/cluster/traffic",
        summary: "Clear the platform-wide default traffic script.",
        auth: [basicVerified, permissionDevOps],
        responses: [
          emptyOk("Empty response; the default traffic script is cleared."),
        ],
        errors: [
          err(
            "401 / 403",
            "DevOps",
            "The caller must be verified and hold DevOps permission.",
          ),
          err(
            "404",
            "Traffic mapper missing",
            "The current environment does not have an enabled traffic mapper.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/cluster/lifecycle",
        summary: "Save and lint the platform-wide default lifecycle script.",
        auth: [basicVerified, permissionDevOps],
        body: [
          json("application/json", "Lifecycle-script payload.", [
            field("lifecycle", "string", "Lifecycle script."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the lint result.", [
            field("lint", "DiagnosticMarker[]", "Script lint result."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "DevOps",
            "The caller must be verified and hold DevOps permission.",
          ),
          err(
            "404",
            "Lifecycle mapper missing",
            "The current environment does not have an enabled lifecycle mapper.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/cluster/lifecycle",
        summary: "Clear the platform-wide default lifecycle script.",
        auth: [basicVerified, permissionDevOps],
        responses: [
          emptyOk("Empty response; the default lifecycle script is cleared."),
        ],
        errors: [
          err(
            "401 / 403",
            "DevOps",
            "The caller must be verified and hold DevOps permission.",
          ),
          err(
            "404",
            "Lifecycle mapper missing",
            "The current environment does not have an enabled lifecycle mapper.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/cluster/calmdown",
        summary: "Read the current user's cluster cooldown timestamp.",
        auth: [basicVerified],
        responses: [
          json(
            "200 OK",
            "Returns the timestamp or `null`.",
            [
              field(
                "timestamp",
                "i64 | null",
                "Cooldown value stored under the current user.",
              ),
            ],
            "null",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified",
            "The caller must be logged in and verified.",
          ),
        ],
      },
    ],
  },
];

export const enClusterRegistryGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Registry Proxy",
    items: [
      {
        method: "ANY",
        uri: "${API_BASE}/cluster/registry/",
        summary: "Proxy Docker Registry requests at the root path.",
        auth: [basicVerified, permissionGame],
        responses: [
          block("upstream", "Returns the raw upstream Registry response."),
        ],
        errors: [
          err(
            "401 / 403",
            "Permission::Game",
            "The caller must be verified and hold game-management permission.",
          ),
          err(
            "412",
            "Registry disabled",
            "The current instance has no enabled registry backend.",
          ),
          err(
            "400",
            "Invalid path",
            "The request cannot be mapped to a valid Registry `v2` path.",
          ),
        ],
      },
      {
        method: "ANY",
        uri: "${API_BASE}/cluster/registry/{*path}",
        summary:
          "Proxy Docker Registry subpaths while enforcing repo and game scope.",
        auth: [basicVerified, permissionGame],
        query: [
          field(
            "...upstream query",
            "query",
            "Forwarded to the upstream Registry as-is.",
          ),
        ],
        body: [
          block(
            "proxy body",
            "The request body and content type are passed through to the upstream Registry.",
          ),
        ],
        responses: [
          block(
            "upstream",
            "Returns the raw upstream status, headers, and body.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Permission::Game",
            "The caller must be verified and hold game-management permission.",
          ),
          err(
            "403",
            "Repo access denied",
            "Non-DevOps callers may only access registry namespaces owned by games they administer.",
          ),
          err(
            "404",
            "Game missing",
            "The mapped repo does not correspond to a real game.",
          ),
          err(
            "412 / 400",
            "Registry unavailable",
            "The registry is disabled, or proxy request construction failed.",
          ),
        ],
      },
    ],
  },
];

export const enEventGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Game Event Stream",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/event/connect",
        summary: "Upgrade to the game event WebSocket.",
        auth: [publicAccess],
        query: [
          field("game_id", "i64", "Game ID."),
          field("token", "string", "Game-level event token."),
          field("client", "string?", "Optional client label.", {
            required: false,
          }),
        ],
        responses: [
          block(
            "101 Switching Protocols",
            "Upgrades to a WebSocket and starts streaming game events.",
          ),
        ],
        errors: [
          err(
            "403",
            "Invalid token",
            "The supplied `game_id` and query `token` do not match.",
          ),
        ],
      },
    ],
  },
];

export const enMediaGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Media Read And Upload",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/media/",
        summary: "Read a media file stream by hash.",
        auth: [publicAccess],
        query: [field("hash", "string", "Media hash.")],
        responses: [
          block(
            "200 stream",
            "Returns the raw file stream with the correct `Content-Type` and CSP headers.",
          ),
        ],
        errors: [
          err(
            "403",
            "Anti-theft blocked",
            "The request host is not in the allowed origin list.",
          ),
          err(
            "404",
            "Media missing",
            "The database cannot find the requested hash.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/media/",
        summary: "Upload one media file and optionally generate a thumbnail.",
        auth: [basicVerified],
        query: [
          field(
            "thumbnail",
            "bool?",
            "Whether to generate a 128px thumbnail.",
            { required: false },
          ),
        ],
        body: [
          block(
            "multipart/form-data",
            "Only the first multipart file field is consumed.",
          ),
        ],
        responses: [
          json("200 OK", "Returns the media model.", [
            field("id", "i64", "Media ID."),
            field("hash", "string", "Media hash."),
            field("uploader_id", "i64", "Uploader ID."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified",
            "The caller must be logged in and verified.",
          ),
          err(
            "429",
            "Upload quota exceeded",
            "The current user exceeded the media upload limit.",
          ),
          err(
            "400",
            "Invalid multipart body",
            "Multipart parsing failed, or there was no file field.",
          ),
        ],
      },
    ],
  },
];

export const enPlatformGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Public Information",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/platform/info",
        summary: "Return the desensitized server config.",
        auth: [publicAccess],
        responses: [
          json(
            "200 OK",
            "Returns the server config that is safe for public clients.",
            [
              field("external_domain", "string", "External domain.", {
                required: false,
              }),
              field("api_base_path", "string", "API base path.", {
                required: false,
              }),
            ],
          ),
        ],
        errors: [
          err(
            "500",
            "Config missing",
            "The server config is missing or unreadable.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/auth",
        summary: "Return the desensitized auth config.",
        auth: [publicAccess],
        responses: [
          json("200 OK", "Returns the desensitized auth config.", [
            field("buffer_time", "i64", "Token buffer time.", {
              required: false,
            }),
            field("expires_time", "i64", "Token expiration time.", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "500",
            "Auth config missing",
            "The current instance has no auth config.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/version",
        summary: "Return the current version string.",
        auth: [publicAccess],
        responses: [
          block("200 OK", "Returns the version as a JSON string.", '"3.8.0"'),
        ],
        errors: [
          err("500", "Version missing", "Version metadata is unavailable."),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/license",
        summary: "Return license metadata and the full embedded license text.",
        auth: [publicAccess],
        responses: [
          json("200 OK", "Returns the license object.", [
            field("spdx_id", "string", "SPDX identifier."),
            field("name", "string", "License name."),
            field("content", "string", "Full license text."),
          ]),
        ],
        errors: [
          err(
            "500",
            "License read failure",
            "The embedded license content is unavailable.",
          ),
        ],
      },
    ],
  },
  {
    title: "Config, Statistics, And Logs",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/platform/config",
        summary: "Read the full platform config.",
        auth: [permissionDevOps],
        responses: [
          json("200 OK", "Returns the full config model.", [
            field("...", "config::Model", "Full persisted config object."),
          ]),
        ],
        errors: [
          err("401 / 403", "DevOps", "The caller must hold DevOps permission."),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/platform/config",
        summary: "Update the full platform config and clear its cache.",
        auth: [permissionDevOps],
        body: [
          json("application/json", "Full config model.", [
            field("...", "config::Model", "Full persisted config object."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated config model.", [
            field("...", "config::Model", "Updated config object."),
          ]),
        ],
        errors: [
          err("401 / 403", "DevOps", "The caller must hold DevOps permission."),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/statistics",
        summary:
          "Return platform-wide user, game, challenge, and submission statistics.",
        auth: [statisticsOrDevOps],
        responses: [
          json("200 OK", "Returns the aggregate statistics object.", [
            field("users", "object", "User statistics."),
            field("institutes", "institute[]", "Institute list."),
            field("games", "game[]", "Game statistics."),
            field("submissions", "object", "Submission statistics."),
            field("challenges", "object", "Challenge statistics."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Statistics | DevOps",
            "The caller must hold statistics or DevOps permission.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/logs",
        summary: "List log files, or download one log file directly.",
        auth: [statisticsOrDevOps],
        query: [
          field(
            "file",
            "string?",
            "Without it, the handler lists files; with it, the handler streams that file.",
            { required: false },
          ),
        ],
        responses: [
          json(
            "200 OK",
            "Without `file`, returns the filename array.",
            [field("0", "string", "Log filename.")],
            '["server.log","audit.log"]',
          ),
          block("200 stream", "With `file`, streams the raw log file."),
        ],
        errors: [
          err(
            "401 / 403",
            "Statistics | DevOps",
            "The caller must hold statistics or DevOps permission.",
          ),
          err("500", "Logging config missing", "No logging config is present."),
          err(
            "404",
            "File missing or escaped",
            "The file does not exist, or the resolved path escapes the log directory.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/logs/query",
        summary:
          "Query log content inside a time window, or proxy a VictoriaLogs request.",
        auth: [statisticsOrDevOps],
        query: [
          field("started_at", "timestamp", "Window start."),
          field("ended_at", "timestamp", "Window end."),
          field("limit", "usize?", "Result limit.", { required: false }),
          field("level", "string?", "Log level filter.", { required: false }),
          field("trace", "string?", "Trace ID.", { required: false }),
          field("from", "string?", "Origin filter.", { required: false }),
          field("account", "string?", "Account filter.", { required: false }),
          field("query", "string?", "Raw upstream query expression.", {
            required: false,
          }),
        ],
        responses: [
          block(
            "upstream",
            "Returns the upstream log backend response body and content type.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Statistics | DevOps",
            "The caller must hold statistics or DevOps permission.",
          ),
          err("500", "Logging config missing", "No logging config is present."),
          err(
            "412",
            "VictoriaLogs disabled",
            "The current instance has no enabled VictoriaLogs backend.",
          ),
          err(
            "500",
            "Proxy failure",
            "The request to the upstream logging backend failed.",
          ),
        ],
      },
    ],
  },
];

export const enRpcGroups: ApiEndpointGroupSpec[] = [
  {
    title: "String Utilities",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/rpc/string/deunicode",
        summary: "Convert input text into an ASCII-friendly slug form.",
        auth: [publicAccess],
        query: [
          field("text", "string", "Source text."),
          field("keep_case", "bool?", "Whether to preserve case.", {
            required: false,
          }),
        ],
        responses: [
          block(
            "200 OK",
            "Returns the transformed plain string.",
            '"moe_ctf_2026"',
          ),
        ],
        errors: [
          err(
            "400",
            "Invalid query",
            "`text` is missing or the query cannot be parsed.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/rpc/string/leet",
        summary: "Convert input text into leetspeak.",
        auth: [publicAccess],
        query: [field("text", "string", "Source text.")],
        responses: [
          block("200 OK", "Returns the transformed plain string.", '"m03_ctf"'),
        ],
        errors: [
          err(
            "400",
            "Invalid query",
            "`text` is missing or the query cannot be parsed.",
          ),
        ],
      },
    ],
  },
];

export const enTrafficGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Instance Traffic Bridge",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/traffic/{token}",
        summary:
          "Upgrade to a WebSocket and bridge traffic into a challenge instance port.",
        auth: [publicAccess],
        query: [field("port", "u16", "Target instance port.")],
        responses: [
          block(
            "101 Switching Protocols",
            "Upgrades to a WebSocket; the backend then links it into the cluster workload.",
          ),
        ],
        errors: [
          err(
            "400",
            "Invalid query",
            "`port` is missing or the query cannot be parsed.",
          ),
        ],
      },
      {
        method: "OPTIONS",
        uri: "${API_BASE}/traffic/{token}",
        summary: "Simple liveness endpoint.",
        auth: [publicAccess],
        responses: [
          block("200 OK", "Returns the plain text `pong`.", '"pong"'),
        ],
        errors: [
          err(
            "500",
            "Unexpected failure",
            "Under normal conditions this handler does not raise explicit errors.",
          ),
        ],
      },
    ],
  },
];

export const enUserGroups: ApiEndpointGroupSpec[] = [
  {
    title: "User List And Profile",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/user/",
        summary:
          "List users with pagination; admins see full rows and other callers see desensitized rows.",
        auth: [publicAccess],
        query: [
          field("page", "u64?", "Page number.", { required: false }),
          field("page_size", "u64?", "Page size.", { required: false }),
          field("order", "string?", "Sort field.", { required: false }),
          field("filter", "string?", "Keyword filter.", { required: false }),
          field("institute_id", "i64?", "Institute filter.", {
            required: false,
          }),
        ],
        responses: [
          json("200 OK", "Returns the paged result tuple.", [
            field("0", "user[]", "User array."),
            field("1", "u64", "Total count."),
          ]),
        ],
        errors: [
          err(
            "400",
            "Invalid query",
            "Pagination or filter params failed to parse.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/user/{user}",
        summary:
          "Read one user; admins or the user themself get full data, others get a desensitized view.",
        auth: [publicAccess],
        data: [prepareUser],
        responses: [
          json("200 OK", "Returns the extended or desensitized user model.", [
            field("id", "i64", "User ID."),
            field("account", "string", "Account."),
            field("nickname", "string", "Nickname."),
          ]),
        ],
        errors: [
          err(
            "404 / 412",
            "User missing",
            "The path parameter is invalid or the target user does not exist.",
          ),
          err(
            "404",
            "Hidden user not visible",
            "The target user is hidden and the caller is neither self nor admin.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/user/{user}",
        summary:
          "Admin-update a user model and revoke that user's active sessions.",
        auth: [permissionUser],
        data: [prepareUser],
        body: [
          json("application/json", "Full user model.", [
            field("account", "string", "Account."),
            field("nickname", "string", "Nickname."),
            field("permissions", "Permission[]", "Permission set."),
            field("hidden", "bool", "Hidden flag."),
            field("banned", "bool", "Banned flag."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated user model.", [
            field("id", "i64", "User ID."),
            field("account", "string", "Account."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User",
            "The caller must hold user-management permission.",
          ),
          err(
            "404 / 412",
            "User missing",
            "The path parameter is invalid or the target user does not exist.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/user/{user}",
        summary: "Admin-delete a user and revoke that user's active sessions.",
        auth: [permissionUser],
        data: [prepareUser],
        responses: [
          json("200 OK", "Returns the deleted user model.", [
            field("id", "i64", "User ID."),
            field("account", "string", "Account."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User",
            "The caller must hold user-management permission.",
          ),
          err(
            "404 / 412",
            "User missing",
            "The path parameter is invalid or the target user does not exist.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/user/{user}/team",
        summary: "List teams the target user has participated in.",
        auth: [publicAccess],
        data: [prepareUser],
        responses: [
          json("200 OK", "Returns the desensitized team array.", [
            field("id", "i64", "Team ID."),
            field("name", "string", "Team name."),
          ]),
        ],
        errors: [
          err(
            "404 / 412",
            "User missing",
            "The path parameter is invalid or the target user does not exist.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/user/{user}/stats",
        summary: "Return submission statistics overview for the target user.",
        auth: [publicAccess],
        data: [prepareUser],
        responses: [
          json("200 OK", "Returns the user submission statistics object.", [
            field("total", "u64", "Total submissions."),
            field("correct", "u64", "Correct submissions."),
            field("challenges", "u64", "Challenge count participated."),
          ]),
        ],
        errors: [
          err(
            "404 / 412",
            "User missing",
            "The path parameter is invalid or the target user does not exist.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/user/{user}/oauth",
        summary: "List OAuth bindings for the target user.",
        auth: [permissionUser],
        data: [prepareUser],
        responses: [
          json("200 OK", "Returns the OAuth extended-model array.", [
            field("id", "i64", "Binding ID."),
            field("provider", "string", "Provider key."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User",
            "The caller must hold user-management permission.",
          ),
          err(
            "404 / 412",
            "User missing",
            "The path parameter is invalid or the target user does not exist.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/user/{user}/ip",
        summary: "List IP records associated with the target user.",
        auth: [permissionUser],
        data: [prepareUser],
        responses: [
          json("200 OK", "Returns the IP-record array.", [
            field("ip", "string", "IP address."),
            field("created_at", "timestamp", "Record timestamp."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User",
            "The caller must hold user-management permission.",
          ),
          err(
            "404 / 412",
            "User missing",
            "The path parameter is invalid or the target user does not exist.",
          ),
        ],
      },
    ],
  },
];

export const enWikiGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Wiki Tree And Articles",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/wiki/",
        summary: "Return the Wiki tree and reuse cache when possible.",
        auth: [publicAccess],
        responses: [
          json("200 OK", "Returns the Wiki tree.", [
            field("id", "i64", "Article ID."),
            field("title", "string", "Title."),
            field("children", "article[]?", "Child nodes.", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err("500", "Query failure", "The database or cache query failed."),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/wiki/{article}",
        summary: "Read one Wiki article.",
        auth: [publicAccess],
        responses: [
          json("200 OK", "Returns the Wiki extended model.", [
            field("id", "i64", "Article ID."),
            field("title", "string", "Title."),
            field("content", "string", "Body."),
          ]),
        ],
        errors: [
          err("404", "Wiki missing", "The target article does not exist."),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/wiki/",
        summary: "Create a Wiki article and clear the tree cache.",
        auth: [permissionWiki],
        body: [
          json("application/json", "Wiki article model.", [
            field("title", "string", "Title."),
            field("content", "string", "Body."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created Wiki article model.", [
            field("id", "i64", "Article ID."),
            field("title", "string", "Title."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Wiki",
            "The caller must hold Wiki-management permission.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/wiki/{article}",
        summary: "Update a Wiki article and clear the tree cache.",
        auth: [permissionWiki],
        body: [
          json("application/json", "Wiki article model.", [
            field("title", "string", "Title."),
            field("content", "string", "Body."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated Wiki article model.", [
            field("id", "i64", "Article ID."),
            field("title", "string", "Title."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Wiki",
            "The caller must hold Wiki-management permission.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/wiki/{article}",
        summary: "Delete a Wiki article and clear the tree cache.",
        auth: [permissionWiki],
        responses: [emptyOk("Empty response; the article is deleted.")],
        errors: [
          err(
            "401 / 403",
            "Wiki",
            "The caller must hold Wiki-management permission.",
          ),
        ],
      },
    ],
  },
];

export const enGameGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Core Objects And Documents",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/",
        summary:
          "List games with pagination and hide hidden games unless the caller may see them.",
        auth: [guestAware],
        query: [
          field("page", "u64?", "Page number.", { required: false }),
          field("page_size", "u64?", "Page size.", { required: false }),
          field("host_type", "string?", "Game type filter.", {
            required: false,
          }),
          field("weight", "string?", "Weight filter.", { required: false }),
        ],
        responses: [
          json("200 OK", "Returns the paged result tuple.", [
            field("0", "game[]", "Game array."),
            field("1", "u64", "Total count."),
          ]),
        ],
        errors: [
          err(
            "400",
            "Invalid query",
            "Pagination or filter params failed to parse.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/",
        summary: "Create a game and allocate its backing bucket.",
        auth: [permissionHost],
        body: [
          json("application/json", "Full game model.", [
            field("...", "game::Model", "Complete game config object."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created game model.", [
            field("id", "i64", "Game ID."),
            field("name", "string", "Game name."),
          ]),
        ],
        errors: [
          err("401 / 403", "Host", "The caller must hold Host permission."),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}",
        summary:
          "Read one game; non-admin callers receive a desensitized view.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json(
            "200 OK",
            "Returns the game model or the desensitized variant.",
            [
              field("id", "i64", "Game ID."),
              field("name", "string", "Game name."),
              field("hidden", "bool", "Hidden flag."),
            ],
          ),
        ],
        errors: [
          err(
            "404 / 412",
            "Game missing",
            "The path parameter is invalid or the game does not exist.",
          ),
          err(
            "404",
            "Hidden game not visible",
            "A non-admin caller requested a hidden game.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}",
        summary:
          "Update a game config and synchronize bucket- or event-related state.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Full game model.", [
            field("...", "game::Model", "Complete game config object."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated game model.", [
            field("id", "i64", "Game ID."),
            field("name", "string", "Game name."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404 / 412",
            "Game or bucket missing",
            "The game does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}",
        summary: "Delete a game and its backing bucket.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field(
            "force",
            "bool?",
            "Whether to force-delete a game that still has challenges.",
            { required: false },
          ),
        ],
        responses: [emptyOk("Empty response; the game is deleted.")],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "412",
            "Challenges still exist",
            "`force=true` was not supplied while the game still contains challenges.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/doc/{doc}",
        summary:
          "Read a game document; `doc` supports `readme`, `training`, or `rules`.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          block(
            "200 OK",
            "Returns the document body as a JSON string.",
            '"# Readme"',
          ),
        ],
        errors: [
          err(
            "400",
            "Invalid doc type",
            "`doc` is not one of the allowed values.",
          ),
          err(
            "404 / 412",
            "Game or bucket missing",
            "The game does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/doc/{doc}",
        summary: "Overwrite a game document.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/json string",
            "Takes the raw string body directly instead of an object wrapper.",
            '"# New Readme"',
          ),
        ],
        responses: [
          block(
            "200 OK",
            "Returns the saved JSON string body.",
            '"# New Readme"',
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "400",
            "Invalid doc type",
            "`doc` is not one of the allowed values.",
          ),
          err(
            "404 / 412",
            "Game or bucket missing",
            "The game does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/introduction",
        summary:
          "Legacy introduction read endpoint; permanently redirects to `doc/readme`.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          block(
            "308 Permanent Redirect",
            "Returns a redirect response whose `Location` points to `doc/readme`.",
          ),
        ],
        errors: [
          err(
            "404 / 412",
            "Game missing",
            "The game does not exist, so the redirect target cannot be generated.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/introduction",
        summary:
          "Legacy-compatible write endpoint that still saves into `readme`.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/json string",
            "Accepts a raw string body.",
            '"# New Readme"',
          ),
          json(
            "application/json object",
            "Also accepts the legacy `{ content }` shape.",
            [field("content", "string | null", "New introduction body.")],
            '{"content":"# New Readme"}',
          ),
        ],
        responses: [
          block(
            "200 OK",
            "Returns the saved JSON string body.",
            '"# New Readme"',
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "400",
            "Invalid payload",
            "The body is neither a string nor a valid `{ content }` object.",
          ),
          err(
            "404 / 412",
            "Game or bucket missing",
            "The game does not exist, or its bucket is unusable.",
          ),
        ],
      },
    ],
  },
  {
    title: "Administrative Operations",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/administrator",
        summary: "List game administrators.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "Returns the administrator user array.", [
            field("id", "i64", "User ID."),
            field("account", "string", "Account."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/administrator",
        summary: "Replace the game administrator ID list.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json(
            "application/json",
            "Array of administrator user IDs.",
            [field("0", "i64", "Administrator user ID.")],
            "[1,2,3]",
          ),
        ],
        responses: [
          json("200 OK", "Returns the updated game model.", [
            field("id", "i64", "Game ID."),
            field("admins", "i64[]", "New administrator list."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/device",
        summary: "List clients currently connected to the event stream.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "Returns the connected device array.", [
            field("client", "string", "Client label."),
            field("address", "string", "Client address."),
            field("connected_at", "timestamp", "Connection time."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/token",
        summary: "Regenerate the game event token.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "Returns the updated game model.", [
            field("id", "i64", "Game ID."),
            field("token", "string?", "New game token.", { required: false }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/submission",
        summary: "Page through game submissions.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("page", "u64?", "Page number.", { required: false }),
          field("page_size", "u64?", "Page size.", { required: false }),
        ],
        responses: [
          json("200 OK", "Returns the paged submission result.", [
            field("0", "submission[]", "Submission array."),
            field("1", "u64", "Total count."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err("400", "Invalid query", "Pagination params failed to parse."),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/audit/",
        summary: "Page through game audit messages.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("page", "u64?", "Page number.", { required: false }),
          field("page_size", "u64?", "Page size.", { required: false }),
        ],
        responses: [
          json("200 OK", "Returns the paged audit result.", [
            field("0", "audit[]", "Audit array."),
            field("1", "u64", "Total count."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err("400", "Invalid query", "Pagination params failed to parse."),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/audit/{audit}",
        summary: "Update one audit record.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareAudit],
        body: [
          json("application/json", "Full audit model.", [
            field("...", "audit::Model", "Audit record object."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated audit record.", [
            field("id", "i64", "Audit record ID."),
            field("state", "string", "New audit state."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404 / 412",
            "Audit missing",
            "The path parameter is invalid or the audit record does not exist.",
          ),
        ],
      },
    ],
  },
  {
    title: "Runtime Scripts And Node Selection",
    items: [
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/traffic",
        summary: "Save and lint the game-level traffic script.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Traffic-script payload.", [
            field("traffic", "string", "Traffic mapping script."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the lint result.", [
            field("lint", "DiagnosticMarker[]", "Script lint result."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404",
            "Traffic mapper missing",
            "The current environment does not have an enabled traffic mapper.",
          ),
          err(
            "404 / 412",
            "Game or bucket missing",
            "The game does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/traffic",
        summary: "Clear the game-level traffic script.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("Empty response; the traffic script is cleared.")],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404",
            "Traffic mapper missing",
            "The current environment does not have an enabled traffic mapper.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/lifecycle",
        summary: "Save and lint the game-level lifecycle script.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Lifecycle-script payload.", [
            field("lifecycle", "string", "Lifecycle script."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the lint result.", [
            field("lint", "DiagnosticMarker[]", "Script lint result."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404",
            "Lifecycle mapper missing",
            "The current environment does not have an enabled lifecycle mapper.",
          ),
          err(
            "404 / 412",
            "Game or bucket missing",
            "The game does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/lifecycle",
        summary: "Clear the game-level lifecycle script.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          emptyOk("Empty response; the lifecycle script is cleared."),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404",
            "Lifecycle mapper missing",
            "The current environment does not have an enabled lifecycle mapper.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/node-selector",
        summary: "Set the game-level default node selector.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Node-selector payload.", [
            field(
              "node_selector",
              "string",
              "Selector used when scheduling game workloads.",
            ),
          ]),
        ],
        responses: [
          block("200 OK", "Returns the updated node-selector string."),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/node-selector",
        summary: "Clear the game-level default node selector.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("Empty response; the node selector is cleared.")],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
    ],
  },
  {
    title: "Git Repository Access",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/repo/",
        summary:
          "Browse the repository path index; the first index build may return `202`.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("path", "string?", "Repository path.", { required: false }),
        ],
        responses: [
          json(
            "200 OK / 202 Accepted",
            "Returns the path index array; the initial index build may return `202` with an empty array.",
            [field("path", "string", "Indexed path.", { required: false })],
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404 / 412",
            "Game or bucket missing",
            "The game does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/repo/{repo}/info/refs",
        summary: "Git smart HTTP refs advertisement endpoint.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field(
            "service",
            "string",
            "`git-upload-pack` or `git-receive-pack`.",
          ),
        ],
        responses: [
          block(
            "git advertisement",
            "Returns the Git protocol refs advertisement stream.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required / hidden check",
            "The caller must be a game administrator, and `git-receive-pack` only works for hidden games.",
          ),
          err(
            "400",
            "Invalid service or Git-Protocol",
            "The `service` value is invalid, or the `Git-Protocol` header is malformed.",
          ),
          err(
            "404 / 412",
            "Game or bucket missing",
            "The game does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "OPTIONS",
        uri: "${API_BASE}/game/{game}/repo/{repo}/info/refs",
        summary: "Uses the same handler as `GET info/refs`.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field(
            "service",
            "string",
            "`git-upload-pack` or `git-receive-pack`.",
          ),
        ],
        responses: [
          block(
            "git advertisement",
            "Returns the same refs advertisement stream as GET.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required / hidden check",
            "The caller must be a game administrator, and `git-receive-pack` only works for hidden games.",
          ),
          err(
            "400",
            "Invalid service or Git-Protocol",
            "The `service` value is invalid, or the `Git-Protocol` header is malformed.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/repo/{repo}/git-upload-pack",
        summary: "Run the stateless Git fetch RPC.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/x-git-upload-pack-request",
            "Raw Git RPC request body.",
          ),
        ],
        responses: [
          block(
            "application/x-git-upload-pack-result",
            "Returns the Git fetch RPC stream.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "400",
            "Invalid content type",
            "The request content type or `Git-Protocol` header does not satisfy Git protocol rules.",
          ),
          err(
            "404 / 412",
            "Game or bucket missing",
            "The game does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "OPTIONS",
        uri: "${API_BASE}/game/{game}/repo/{repo}/git-upload-pack",
        summary: "Uses the same handler as `POST git-upload-pack`.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/x-git-upload-pack-request",
            "Raw Git RPC request body.",
          ),
        ],
        responses: [
          block(
            "application/x-git-upload-pack-result",
            "Returns the Git fetch RPC stream.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "400",
            "Invalid content type",
            "The request content type or `Git-Protocol` header does not satisfy Git protocol rules.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/repo/{repo}/git-receive-pack",
        summary:
          "Run the stateless Git push RPC and trigger post-receive sync.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/x-git-receive-pack-request",
            "Raw Git RPC request body.",
          ),
        ],
        responses: [
          block(
            "application/x-git-receive-pack-result",
            "Returns the Git push RPC stream.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required / hidden check",
            "The caller must be a game administrator, and only hidden games are writable.",
          ),
          err(
            "400",
            "Invalid content type",
            "The request content type or `Git-Protocol` header does not satisfy Git protocol rules.",
          ),
          err(
            "409",
            "Repository lock conflict",
            "Another write flow already holds the repository lock.",
          ),
          err(
            "404 / 412",
            "Game, bucket, or server config missing",
            "The game does not exist, the bucket is unusable, or internal post-receive dependencies are unavailable.",
          ),
        ],
      },
      {
        method: "OPTIONS",
        uri: "${API_BASE}/game/{game}/repo/{repo}/git-receive-pack",
        summary: "Uses the same handler as `POST git-receive-pack`.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/x-git-receive-pack-request",
            "Raw Git RPC request body.",
          ),
        ],
        responses: [
          block(
            "application/x-git-receive-pack-result",
            "Returns the Git push RPC stream.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required / hidden check",
            "The caller must be a game administrator, and only hidden games are writable.",
          ),
          err(
            "400",
            "Invalid content type",
            "The request content type or `Git-Protocol` header does not satisfy Git protocol rules.",
          ),
        ],
      },
    ],
  },
  {
    title: "Per-Game Registry",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/registry/config",
        summary: "Read the per-game registry config.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json(
            "200 OK",
            "Returns the registry config object or `null`.",
            [
              field(
                "...",
                "registry config | null",
                "Per-game registry config.",
              ),
            ],
            "null",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/registry/refresh",
        summary: "Clear the per-game registry cache.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("Empty response; the registry cache is cleared.")],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/registry/",
        summary: "List image repositories inside the game namespace.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json(
            "200 OK",
            "Returns the repository-name array.",
            [field("0", "string", "Image repository name.")],
            '["web","checker"]',
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404",
            "Registry unavailable",
            "The current environment has no usable Registry backend.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/registry/",
        summary: "Upload an image file into the per-game registry.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "multipart/form-data",
            "Only the first multipart file field is consumed; the route limit is 2 GiB.",
          ),
        ],
        responses: [emptyOk("Empty response; image import has started.")],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404",
            "Registry unavailable",
            "The current environment has no usable Registry backend.",
          ),
          err(
            "400",
            "Invalid upload body",
            "Multipart parsing failed, or there was no file field.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/registry/{image}",
        summary: "List tags for one image repository.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json(
            "200 OK",
            "Returns the tag-name array.",
            [field("0", "string", "Tag name.")],
            '["latest","2026-qual"]',
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404",
            "Registry unavailable",
            "The current environment has no usable Registry backend.",
          ),
          err(
            "400",
            "Missing image name",
            "The image path parameter is empty or invalid.",
          ),
        ],
      },
    ],
  },
  {
    title: "Participant View And Export",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/solve",
        summary: "Read the current caller solve records inside the game.",
        auth: [gameAccess],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "Returns the solve or submission array.", [
            field("challenge_id", "i64", "Challenge ID.", { required: false }),
            field("solved_at", "timestamp", "Solve timestamp.", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "403",
            "Game context denied",
            "The caller is not a valid participant, team state is invalid, or the game is not visible for the caller.",
          ),
          err(
            "404 / 412",
            "Game missing",
            "The path parameter is invalid or the game does not exist.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/instance",
        summary: "Read the current caller running instance list.",
        auth: [gameAccess],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "Returns the instance array.", [
            field("name", "string", "Instance name."),
            field("ports", "u16[]", "Exposed ports."),
            field("challenge_id", "i64", "Challenge ID."),
          ]),
        ],
        errors: [
          err(
            "403",
            "Game context denied",
            "The caller is not a valid participant, team state is invalid, or the game is not visible for the caller.",
          ),
          err(
            "404 / 412",
            "Game or cluster unavailable",
            "The game does not exist, or cluster / env dependencies are unavailable.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/statistics/",
        summary: "Return the game-level statistics object.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("training", "bool?", "Training export mode.", {
            required: false,
          }),
          field("institute", "i64?", "Institute filter.", { required: false }),
        ],
        responses: [
          json("200 OK", "Returns the `GameStatistics` object.", [
            field("...", "GameStatistics", "Game-level aggregate statistics."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err("400", "Invalid query", "Export params failed to parse."),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/statistics/export",
        summary: "Export statistics, scoreboard, and audit data.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("training", "bool?", "Training export mode.", {
            required: false,
          }),
          field("institute", "i64?", "Institute filter.", { required: false }),
        ],
        responses: [
          json("200 OK", "Returns the export bundle.", [
            field("statistics", "object", "Game statistics."),
            field("scoreboard", "object", "Scoreboard and members."),
            field("audits", "audit[]", "Audit rows."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err("400", "Invalid query", "Export params failed to parse."),
        ],
      },
    ],
  },
];

export const enGameChallengeGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Challenge Collection And Publishing",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/",
        summary:
          "List challenges with pagination; non-admin callers only see challenges that satisfy visibility rules.",
        auth: [basicVerified, gameAccess],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("page", "u64?", "Page number.", { required: false }),
          field("page_size", "u64?", "Page size.", { required: false }),
        ],
        responses: [
          json("200 OK", "Returns the paged challenge result.", [
            field("0", "challenge[]", "Challenge array."),
            field("1", "u64", "Total count."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified + game_access_required",
            "The caller must be logged in, verified, and allowed to access the game.",
          ),
          err(
            "403",
            "Game not started",
            "A non-admin caller requested standard game challenges before the game start time.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/",
        summary: "Create a hidden challenge and allocate its bucket.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Full challenge model.", [
            field(
              "...",
              "challenge::Model",
              "Complete challenge config object.",
            ),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created challenge model.", [
            field("id", "i64", "Challenge ID."),
            field("name", "string", "Challenge name."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "404 / 412",
            "Game or bucket missing",
            "The game does not exist, or the game bucket is unusable.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}",
        summary:
          "Read one challenge; non-admin callers see the desensitized form.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "Returns the challenge model.", [
            field("id", "i64", "Challenge ID."),
            field("name", "string", "Challenge name."),
            field("hidden", "bool", "Hidden flag."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
          err(
            "404 / 412",
            "Game or challenge missing",
            "The path parameter is invalid, or the game / challenge does not exist.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}",
        summary:
          "Update a challenge config; the challenge must currently be hidden.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "Full challenge model.", [
            field(
              "...",
              "challenge::Model",
              "Complete challenge config object.",
            ),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated challenge model.", [
            field("id", "i64", "Challenge ID."),
            field("name", "string", "Challenge name."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "412",
            "Challenge must be hidden",
            "A public challenge cannot be updated through this path.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}",
        summary: "Delete the challenge and its bucket.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [emptyOk("Empty response; the challenge is deleted.")],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "404 / 412",
            "Challenge or bucket missing",
            "The challenge does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/publish",
        summary:
          "Publish a challenge after checker lint and other prechecks pass.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "Returns the published challenge model.", [
            field("id", "i64", "Challenge ID."),
            field("hidden", "bool", "Usually `false` after publishing."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "412",
            "Publish precheck failed",
            "Checker lint failed or the bucket state is invalid.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/publish",
        summary: "Unpublish a challenge.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "Returns the unpublished challenge model.", [
            field("id", "i64", "Challenge ID."),
            field("hidden", "bool", "Usually `true` after unpublishing."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/history",
        summary:
          "Return the Git or bucket history for the challenge directory.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "Returns the history array.", [
            field(
              "...",
              "history[]",
              "History records for the challenge directory.",
            ),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "404 / 412",
            "Challenge or bucket missing",
            "The challenge does not exist, or its bucket is unusable.",
          ),
        ],
      },
    ],
  },
  {
    title: "Answer, Files, And Environment",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/answer",
        summary:
          "Read the challenge answer; non-admin callers are still subject to archive policy.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          block(
            "200 OK",
            "Returns the answer as a JSON string.",
            '"flag{example}"',
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
          err(
            "403",
            "Answer not yet visible",
            "The game is not archived and the caller is not an administrator.",
          ),
          err(
            "404 / 412",
            "Challenge or bucket missing",
            "The challenge does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/answer",
        summary: "Overwrite the stored challenge answer.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          block(
            "application/json string",
            "Takes the raw string body directly.",
            '"flag{new}"',
          ),
        ],
        responses: [
          block(
            "200 OK",
            "Returns the saved answer as a JSON string.",
            '"flag{new}"',
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "404 / 412",
            "Challenge or bucket missing",
            "The challenge does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/file",
        summary:
          "Read the challenge file list, or stream one attachment directly.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field(
            "folder",
            "string?",
            "In admin mode, one of `static`, `mapped`, or `checker`.",
            { required: false },
          ),
          field(
            "file",
            "string?",
            "When supplied, the handler streams that file.",
            { required: false },
          ),
          field("all", "bool?", "In admin mode, whether to list all folders.", {
            required: false,
          }),
        ],
        responses: [
          json(
            "200 OK",
            "Without `file`, returns the file list.",
            [field("0", "string", "Filename.")],
            '["dist.zip","attachments.txt"]',
          ),
          block("200 stream", "With `file`, streams the attachment directly."),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
          err(
            "403",
            "Folder overreach",
            "A normal caller requested `all=true` or the `checker` folder.",
          ),
          err(
            "404",
            "Attachment missing",
            "The requested file does not exist or is not visible to the caller.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/file/",
        summary: "Upload challenge attachments.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field(
            "folder",
            "string",
            "Target folder, usually `static`, `mapped`, or `checker`.",
          ),
        ],
        body: [
          block(
            "multipart/form-data",
            "Consumes multipart file fields; the route limit is 1 GiB.",
          ),
        ],
        responses: [
          emptyOk("Empty response; files are written into the bucket."),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "412",
            "Challenge must be hidden",
            "A published challenge cannot have files modified through this path.",
          ),
          err(
            "400",
            "Invalid upload body",
            "Multipart parsing failed, or a filename was missing.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/file/",
        summary: "Delete one challenge attachment.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field("folder", "string", "Target folder."),
          field("file", "string", "Filename to delete."),
        ],
        responses: [emptyOk("Empty response; the attachment is deleted.")],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "412",
            "Challenge must be hidden",
            "A published challenge cannot have files modified through this path.",
          ),
          err(
            "400",
            "Missing query params",
            "`folder` or `file` was not supplied.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/env",
        summary:
          "Read the online environment config; non-admin callers get the desensitized version.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json(
            "200 OK",
            "Returns the environment config object or `null`.",
            [
              field(
                "...",
                "ChallengeEnv | null",
                "Challenge online environment config.",
              ),
            ],
            "null",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
          err(
            "404 / 412",
            "Challenge or bucket missing",
            "The challenge does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/env",
        summary: "Save the challenge online environment config.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "ChallengeEnv config object.", [
            field("...", "ChallengeEnv", "Online environment config object."),
          ]),
        ],
        responses: [
          emptyOk("Empty response; the environment config is saved."),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "412",
            "Challenge must be hidden",
            "A published challenge cannot have its environment modified through this path.",
          ),
          err(
            "400",
            "Port config conflict",
            "Explicit validation such as duplicate exposed ports failed.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/env",
        summary: "Delete the challenge online environment config.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          emptyOk("Empty response; the environment config is deleted."),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "412",
            "Challenge must be hidden",
            "A published challenge cannot have its environment modified through this path.",
          ),
        ],
      },
    ],
  },
  {
    title: "Checker, Hints, Submission, And Instances",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/instance",
        summary: "Admin-only view of all running instances for this challenge.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "Returns the instance array.", [
            field("name", "string", "Instance name."),
            field("ports", "u16[]", "Exposed ports."),
            field("user_id", "i64", "Owner user ID."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/instance",
        summary: "Start the current caller challenge instance.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          emptyOk("Empty response; the instance-start request is accepted."),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
          err(
            "412",
            "Environment precondition failed",
            "The cluster is disabled, no env is configured, no exposed port exists, or per-user/per-team/cooldown limits were hit.",
          ),
          err(
            "409",
            "Instance already exists",
            "The current user or team already has a running instance.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/instance",
        summary: "Delay or renew the current caller instance.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [emptyOk("Empty response; the renew request is accepted.")],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
          err(
            "404",
            "Instance missing",
            "The current caller has no running instance to renew.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/instance",
        summary: "Stop the current caller instance.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [emptyOk("Empty response; the stop request is accepted.")],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
          err(
            "404",
            "Instance missing",
            "The current caller has no running instance to stop.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/checker",
        summary:
          "Read the checker script and optionally return its lint result.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field("lint", "bool?", "Whether to include the lint result.", {
            required: false,
          }),
        ],
        responses: [
          json("200 OK", "Returns the checker content and lint result.", [
            field("script", "string", "Checker script."),
            field("lint", "DiagnosticMarker[]", "Lint result."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "404 / 412",
            "Challenge or bucket missing",
            "The challenge does not exist, or its bucket is unusable.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/checker",
        summary: "Overwrite the checker script.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "Checker-save payload.", [
            field("content", "string", "New checker script text."),
          ]),
        ],
        responses: [
          emptyOk(
            "Empty response; the checker script is updated and related cache is invalidated.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "412",
            "Challenge must be hidden",
            "A published challenge cannot have its checker modified through this path.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/hint",
        summary: "Read the challenge hint list.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "Returns the hint array.", [
            field("id", "i64", "Hint ID."),
            field(
              "content",
              "string",
              "Hint content or its desensitized form.",
            ),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/hint",
        summary: "Create a new hint.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "Hint model.", [
            field("content", "string", "Hint text."),
            field("price", "i64?", "Hint price.", { required: false }),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created hint model.", [
            field("id", "i64", "Hint ID."),
            field("content", "string", "Hint content."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/hint",
        summary: "Delete one hint.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [field("id", "i64", "Hint ID.")],
        responses: [emptyOk("Empty response; the hint is deleted.")],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err("400", "Missing query param", "A valid `id` was not supplied."),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/hint/unlock",
        summary: "Spend team score to unlock a paid hint.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "Hint-unlock payload.", [
            field("id", "i64", "Hint ID to unlock."),
          ]),
        ],
        responses: [
          json(
            "200 OK",
            "Returns the extra or score-change record created by the unlock flow.",
            [
              field("id", "i64", "Record ID."),
              field("score", "i64", "Score delta."),
            ],
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
          err(
            "403",
            "Game state denied",
            "The game is not in progress or the challenge is not released.",
          ),
          err(
            "409 / 412",
            "Unlock not needed or impossible",
            "The hint is already visible, already unlocked, does not belong to the challenge, or the team score is insufficient.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/submission",
        summary: "Admin-paginate all submissions for this challenge.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field("page", "u64?", "Page number.", { required: false }),
          field("page_size", "u64?", "Page size.", { required: false }),
        ],
        responses: [
          json("200 OK", "Returns the paged submission result.", [
            field("0", "submission[]", "Submission array."),
            field("1", "u64", "Total count."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin permission denied",
            "The caller must be logged in, verified, and a game administrator.",
          ),
          err("400", "Invalid query", "Pagination params failed to parse."),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/submit",
        summary:
          "Read submission state; with `id`, return one submission, otherwise return solve overview.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field("id", "i64?", "When present, fetch one submission by ID.", {
            required: false,
          }),
        ],
        responses: [
          json(
            "200 OK",
            "Returns either the submission model or the `{ solved, solves }` summary object.",
            [
              field(
                "solved",
                "bool",
                "Whether the caller has solved the challenge.",
                { required: false },
              ),
              field("solves", "i64", "Solve count for the caller.", {
                required: false,
              }),
            ],
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
          err(
            "404",
            "Submission missing",
            "When `id` is used, the submission does not exist or is not owned by the caller.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/submit",
        summary: "Submit a flag and enqueue checker work.",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json(
            "application/json",
            "Submission payload.",
            [field("content", "string", "Flag or answer text.")],
            '{"content":"flag{example}"}',
          ),
        ],
        responses: [
          json("200 OK", "Returns the created submission model.", [
            field("id", "i64", "Submission ID."),
            field("state", "string", "Current submission state."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "The caller must be logged in, verified, and satisfy challenge access rules.",
          ),
          err(
            "403",
            "Prerequisites not met",
            "The team has not solved the prerequisite challenges yet; finish them before submitting.",
          ),
          err(
            "429",
            "Submission throttled",
            "Too many submissions were created in the active rate window.",
          ),
        ],
      },
    ],
  },
  {
    title: "Prerequisites",
    items: [
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/prerequisites",
        summary:
          "Updates only the challenge prerequisites and unlock limit; also allowed on published challenges since neither field alters scoring.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json(
            "application/json",
            "Prerequisite payload.",
            [
              field(
                "prerequisites",
                "i64[]",
                "Prerequisite challenge IDs; existence is verified, self references and cycles are rejected.",
              ),
              field(
                "unlock_limit",
                "i32",
                "How many prerequisites must be solved; `0` means all.",
              ),
            ],
            '{"prerequisites":[1,2,3],"unlock_limit":2}',
          ),
        ],
        responses: [
          json("200 OK", "Returns the updated challenge model.", [
            field("prerequisites", "i64[]", "Prerequisite challenge IDs."),
            field("unlock_limit", "i32", "Unlock count."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Insufficient admin permissions",
            "The caller must be logged in, verified, and a game admin.",
          ),
          err(
            "400",
            "Invalid prerequisites",
            "A prerequisite does not exist, references itself, forms a cycle, or the unlock limit is out of range.",
          ),
        ],
      },
    ],
  },
];

export const enGameMilestoneGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Milestones",
    description:
      "Game-scoped static bonus goals: once a team solves enough prerequisite challenges it earns the `bonus_score`, which counts towards the team total. `unlock_limit` `0` means every prerequisite is required.",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/milestone/",
        summary: "List all milestones of the game.",
        auth: [basicVerified, gameAccess],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "Returns an array of milestone models.", [
            field("id", "i64", "Milestone ID."),
            field("name", "string", "Milestone name."),
            field("description", "string", "Milestone description."),
            field("prerequisites", "i64[]", "Prerequisite challenge IDs."),
            field(
              "unlock_limit",
              "i32",
              "How many prerequisites must be solved; `0` means all.",
            ),
            field("bonus_score", "i32", "Static bonus awarded on achievement."),
            field("avatar", "string?", "Milestone icon.", { required: false }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified + game_access_required",
            "The caller must be logged in, verified, and able to access the game.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/milestone/",
        summary: "Create a milestone and mirror it into the game bucket.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Complete milestone model.", [
            field(
              "...",
              "challenge_milestone::Model",
              "Full milestone configuration.",
            ),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created milestone model.", [
            field("id", "i64", "Milestone ID."),
            field("name", "string", "Milestone name."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Insufficient admin permissions",
            "The caller must be logged in, verified, and a game admin.",
          ),
          err(
            "400",
            "Validation failed",
            "Name or description blank, bonus out of range, or fields too long.",
          ),
          err(
            "409",
            "Name conflict",
            "A milestone with the same name already exists in this game.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/milestone/{challenge_milestone}",
        summary:
          "Update milestone attributes; team scores are rescored game-wide afterwards.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Complete milestone model.", [
            field(
              "...",
              "challenge_milestone::Model",
              "Full milestone configuration.",
            ),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated milestone model.", [
            field("id", "i64", "Milestone ID."),
            field("name", "string", "Milestone name."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Insufficient admin permissions",
            "The caller must be logged in, verified, and a game admin; cross-game access returns 403.",
          ),
          err(
            "400",
            "Validation failed",
            "Name or description blank, bonus out of range, or fields too long.",
          ),
          err(
            "409",
            "Name conflict",
            "A milestone with the same name already exists in this game.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/milestone/{challenge_milestone}",
        summary: "Delete one milestone and rescore teams game-wide.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("The milestone has been deleted.")],
        errors: [
          err(
            "401 / 403",
            "Insufficient admin permissions",
            "The caller must be logged in, verified, and a game admin; cross-game access returns 403.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/milestone/all",
        summary:
          "Delete every milestone of the game and rescore teams game-wide.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("All milestones have been deleted.")],
        errors: [
          err(
            "401 / 403",
            "Insufficient admin permissions",
            "The caller must be logged in, verified, and a game admin.",
          ),
        ],
      },
    ],
  },
];

export const enGameChatGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Chat Sessions",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/chat/unread",
        summary: "Read unread administrator messages for the current team.",
        auth: [basicVerified, gameAccess],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "Returns the unread chat array.", [
            field("id", "i64", "Message ID."),
            field("content", "string", "Message content."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified + game_access_required",
            "The caller must be logged in, verified, and allowed into the game.",
          ),
          err(
            "412",
            "Hammer disabled",
            "The game does not enable the hammer or chat policy.",
          ),
          err(
            "404",
            "Team missing",
            "The current caller has no team in the game.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/chat/admin/",
        summary: "Admin-only paged chat-session list.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("page", "u64?", "Page number.", { required: false }),
          field("page_size", "u64?", "Page size.", { required: false }),
          field("challenge_id", "i64?", "Challenge filter.", {
            required: false,
          }),
        ],
        responses: [
          json("200 OK", "Returns the chat-session array.", [
            field("...", "chat session[]", "Session model array."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "412",
            "Hammer disabled",
            "The game does not enable the hammer or chat policy.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/chat/admin/session",
        summary: "Admin-only view of one team and challenge chat thread.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("team_id", "i64", "Team ID."),
          field("challenge_id", "i64", "Challenge ID."),
        ],
        responses: [
          json("200 OK", "Returns the chat-message array.", [
            field("id", "i64", "Message ID."),
            field("content", "string", "Message content."),
            field(
              "is_admin",
              "bool",
              "Whether the message was sent by an admin.",
            ),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "412",
            "Hammer disabled",
            "The game does not enable the hammer or chat policy.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/chat/admin/session",
        summary: "Send an administrator reply into one chat thread.",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("team_id", "i64", "Team ID."),
          field("challenge_id", "i64", "Challenge ID."),
        ],
        body: [
          json("application/json", "Chat message payload.", [
            field("content", "string", "Message body."),
          ]),
        ],
        responses: [
          emptyOk(
            "Empty response; the admin message is written into the thread.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Admin access required",
            "The caller must be logged in, verified, and be a game administrator.",
          ),
          err(
            "412",
            "Hammer disabled",
            "The game does not enable the hammer or chat policy.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/chat/{challenge}/",
        summary:
          "Participant view of the current team chat thread for one challenge.",
        auth: [basicVerified, gameAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "Returns the chat-message array.", [
            field("id", "i64", "Message ID."),
            field("content", "string", "Message content."),
            field(
              "is_admin",
              "bool",
              "Whether the message was sent by an admin.",
            ),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified + game_access_required",
            "The caller must be logged in, verified, and allowed into the game.",
          ),
          err(
            "412",
            "Hammer disabled",
            "The game does not enable the hammer or chat policy.",
          ),
          err(
            "404",
            "Team missing",
            "The current caller has no team in the game.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/chat/{challenge}/",
        summary:
          "Send a participant message; repeated consecutive messages are throttled.",
        auth: [basicVerified, gameAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "Chat message payload.", [
            field("content", "string", "Message body."),
          ]),
        ],
        responses: [
          emptyOk(
            "Empty response; the message is written and an event is published.",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified + game_access_required",
            "The caller must be logged in, verified, and allowed into the game.",
          ),
          err(
            "412",
            "Hammer disabled",
            "The game does not enable the hammer or chat policy.",
          ),
          err(
            "404",
            "Team missing",
            "The current caller has no team in the game.",
          ),
          err(
            "429",
            "Wait for an admin reply",
            "A participant may send at most three consecutive messages before an admin responds.",
          ),
        ],
      },
    ],
  },
];

export const enGameTeamGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Current Team",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/self",
        summary: "Return the expanded model of the current caller team.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "Returns the expanded team model.", [
            field("id", "i64", "Team ID."),
            field("name", "string", "Team name."),
            field("members", "user[]", "Member list.", { required: false }),
          ]),
        ],
        errors: [
          err("404", "No team", "The current caller has no team in this game."),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/team/self",
        summary: "Update the current team name, tag, or institute.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Team-update payload.", [
            field("name", "string", "Team name."),
            field("tag", "string?", "Team tag.", { required: false }),
            field("institute_id", "i64?", "Institute ID.", { required: false }),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated team model.", [
            field("id", "i64", "Team ID."),
            field("name", "string", "Team name."),
          ]),
        ],
        errors: [
          err("404", "No team", "The current caller has no team in this game."),
          err(
            "412",
            "Game state or institute validation failed",
            "The game is archived, or the member institutes do not match the target institute.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/team/self",
        summary:
          "Leave the current team; the team is deleted if it becomes empty.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("Empty response; the leave operation succeeded.")],
        errors: [
          err("404", "No team", "The current caller has no team in this game."),
          err(
            "412",
            "Game state denied",
            "A team cannot be left while the game is in progress or already archived.",
          ),
        ],
      },
    ],
  },
  {
    title: "Create, Join, And Query",
    items: [
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/team/",
        summary: "Create a new team.",
        auth: [basicVerified],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Team-create payload.", [
            field("name", "string", "Team name."),
            field("tag", "string?", "Team tag.", { required: false }),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created team model.", [
            field("id", "i64", "Team ID."),
            field("token", "string", "Join token."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified",
            "The caller must be logged in and verified.",
          ),
          err(
            "412",
            "Game state denied",
            "The game is not yet joinable, already over, or the caller institute is not allowed.",
          ),
          err(
            "409",
            "Already on a team",
            "The current caller already belongs to a team.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/team/",
        summary: "Join an existing team by token.",
        auth: [basicVerified],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Team-join payload.", [
            field("token", "string", "Team join token."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the joined team model.", [
            field("id", "i64", "Team ID."),
            field("name", "string", "Team name."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified",
            "The caller must be logged in and verified.",
          ),
          err(
            "412",
            "Game or team validation failed",
            "The game is not joinable, the team is full, or the institute does not match.",
          ),
          err(
            "409",
            "Already on a team",
            "The current caller already belongs to a team.",
          ),
          err(
            "404",
            "Team missing",
            "The join token does not map to a real team.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/",
        summary: "List teams in the game with pagination and filters.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("page", "u64?", "Page number.", { required: false }),
          field("page_size", "u64?", "Page size.", { required: false }),
          field("order", "string?", "Sort field.", { required: false }),
          field("filter", "string?", "Keyword filter.", { required: false }),
          field("institute_id", "i64?", "Institute filter.", {
            required: false,
          }),
          field("asc", "bool?", "Ascending order flag.", { required: false }),
          field("min_state", "i32?", "Minimum state filter.", {
            required: false,
          }),
        ],
        responses: [
          json("200 OK", "Returns the paged result tuple.", [
            field("0", "team[]", "Team array."),
            field("1", "u64", "Total count."),
          ]),
        ],
        errors: [
          err(
            "400",
            "Invalid query",
            "Pagination or filter params failed to parse.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/query",
        summary: "Resolve a team by its join token.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        query: [field("token", "string", "Team join token.")],
        responses: [
          json("200 OK", "Returns the team model.", [
            field("id", "i64", "Team ID."),
            field("name", "string", "Team name."),
          ]),
        ],
        errors: [
          err(
            "404",
            "Team missing",
            "The join token does not map to a real team.",
          ),
        ],
      },
    ],
  },
  {
    title: "Team Detail And Extra Score Items",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/{team}",
        summary:
          "Read one team; non-admin callers receive the desensitized view.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        query: [
          field("ex", "bool?", "Whether to request the expanded model.", {
            required: false,
          }),
        ],
        responses: [
          json("200 OK", "Returns the team model or its expanded variant.", [
            field("id", "i64", "Team ID."),
            field("name", "string", "Team name."),
          ]),
        ],
        errors: [
          err(
            "404 / 412",
            "Team missing",
            "The path parameter is invalid or the team does not exist.",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/team/{team}",
        summary: "Admin-update the full team model.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        body: [
          json("application/json", "Full team model.", [
            field("...", "team::Model", "Complete team object."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the updated team model.", [
            field("id", "i64", "Team ID."),
            field("name", "string", "Team name."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404 / 412",
            "Team missing",
            "The path parameter is invalid or the team does not exist.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/team/{team}",
        summary: "Admin-delete a team.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        responses: [emptyOk("Empty response; the team is deleted.")],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/{team}/rank",
        summary: "Compute the current rank for one team.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        responses: [
          json(
            "200 OK",
            "Returns the rank value.",
            [field("rank", "u64", "Current rank.")],
            "1",
          ),
        ],
        errors: [
          err(
            "412",
            "Invalid team state",
            "A non-valid team state cannot participate in rank calculation.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/{team}/member",
        summary: "Read the team member list.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        responses: [
          json("200 OK", "Returns the member array.", [
            field("id", "i64", "User ID."),
            field("nickname", "string", "Nickname."),
          ]),
        ],
        errors: [
          err(
            "404 / 412",
            "Team missing",
            "The path parameter is invalid or the team does not exist.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/{team}/solve",
        summary: "Read the team solve list.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        responses: [
          json("200 OK", "Returns the solve or submission array.", [
            field("challenge_id", "i64", "Challenge ID.", { required: false }),
            field("solved_at", "timestamp", "Solve timestamp.", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "404 / 412",
            "Team missing",
            "The path parameter is invalid or the team does not exist.",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/{team}/extra",
        summary: "Read the extra score-change items attached to the team.",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        responses: [
          json("200 OK", "Returns the extra-item array.", [
            field("id", "i64", "Record ID."),
            field("score", "i64", "Score delta."),
          ]),
        ],
        errors: [
          err(
            "404 / 412",
            "Team missing",
            "The path parameter is invalid or the team does not exist.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/team/{team}/extra",
        summary: "Admin-create an extra score-change item for the team.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        body: [
          json("application/json", "Extra model.", [
            field("score", "i64", "Score delta."),
            field("reason", "string?", "Reason text.", { required: false }),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created extra model.", [
            field("id", "i64", "Record ID."),
            field("score", "i64", "Score delta."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/team/{team}/extra",
        summary: "Admin-delete an extra score-change item for the team.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        query: [field("id", "i64", "Extra record ID.")],
        responses: [emptyOk("Empty response; the extra item is deleted.")],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404",
            "Record missing",
            "The extra item does not exist or does not belong to this team.",
          ),
        ],
      },
    ],
  },
];

export const enGameNotificationGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Game Notifications",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/notification/",
        summary: "Read the game notification list.",
        auth: [gameAccess],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "Returns the notification array.", [
            field("id", "i64", "Notification ID."),
            field("title", "string", "Title."),
            field("content", "string", "Body."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_access_required",
            "The caller must be logged in and allowed to access the game.",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/notification/",
        summary: "Create a game notification.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "Notification model.", [
            field("title", "string", "Title."),
            field("content", "string", "Body."),
          ]),
        ],
        responses: [
          json("200 OK", "Returns the created notification model.", [
            field("id", "i64", "Notification ID."),
            field("title", "string", "Title."),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/notification/{notification}/",
        summary: "Delete a game notification.",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareNotification],
        responses: [emptyOk("Empty response; the notification is deleted.")],
        errors: [
          err(
            "401 / 403",
            "game_admin_required",
            "The caller must be a game administrator.",
          ),
          err(
            "404 / 412",
            "Notification missing",
            "The path parameter is invalid or the notification does not exist.",
          ),
        ],
      },
    ],
  },
];

export const enInternalGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Internal Git Hook",
    items: [
      {
        method: "POST",
        uri: "${API_BASE}/internal/git-hook/post-receive",
        summary:
          "Process the temporary post-receive hook and stream repository sync logs.",
        auth: [internalHookAuth],
        query: [
          field("session", "string", "One-time session key."),
          field("auth", "string", "One-time auth string."),
        ],
        body: [
          block(
            "text/plain",
            "Raw Git post-receive payload, usually newline-delimited `<old> <new> <ref>` rows.",
          ),
        ],
        responses: [
          block(
            "text/plain stream",
            "Streams the repository-sync progress log.",
          ),
        ],
        errors: [
          err(
            "403",
            "Source or auth denied",
            "The request is not from localhost, or the `session` / `auth` pair does not match.",
          ),
          err(
            "410",
            "Hook expired",
            "The one-time hook session is no longer available.",
          ),
          err(
            "400",
            "Invalid payload",
            "The request body is not valid UTF-8, or the row format does not match Git post-receive output.",
          ),
        ],
      },
    ],
  },
];

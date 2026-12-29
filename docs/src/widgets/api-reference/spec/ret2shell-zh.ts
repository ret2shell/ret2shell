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
  description: "无需登录即可访问，是否真正放行由 handler 内部逻辑决定。",
};

const guestAware: ApiBehaviorSpec = {
  name: "Guest-aware",
  description: "路由层不强制登录，调用者身份只影响过滤、脱敏和分支行为。",
};

const basic: ApiBehaviorSpec = {
  name: "Basic",
  description: "需要已登录用户。",
};

const verified: ApiBehaviorSpec = {
  name: "Verified",
  description: "需要已登录且邮箱验证已完成的用户。",
};

const basicVerified: ApiBehaviorSpec = {
  name: "Basic + Verified",
  description: "需要同时通过登录态与邮箱验证检查。",
};

const permissionUser: ApiBehaviorSpec = {
  name: "Permission::User",
  description: "需要平台级用户管理权限。",
};

const permissionBulletin: ApiBehaviorSpec = {
  name: "Permission::Bulletin",
  description: "需要公告管理权限。",
};

const permissionCalendar: ApiBehaviorSpec = {
  name: "Permission::Calendar",
  description: "需要日历管理权限。",
};

const permissionDevOps: ApiBehaviorSpec = {
  name: "Permission::DevOps",
  description: "需要平台运维权限。",
};

const permissionWiki: ApiBehaviorSpec = {
  name: "Permission::Wiki",
  description: "需要 Wiki 管理权限。",
};

const permissionGame: ApiBehaviorSpec = {
  name: "Permission::Game",
  description: "需要比赛级管理权限，用于镜像仓库等受限资源。",
};

const permissionHost: ApiBehaviorSpec = {
  name: "Permission::Host",
  description: "需要创建与管理比赛的 Host 权限。",
};

const permissionStatistics: ApiBehaviorSpec = {
  name: "Permission::Statistics",
  description: "需要平台级统计与日志查看权限。",
};

const statisticsOrDevOps: ApiBehaviorSpec = {
  name: "Statistics | DevOps",
  description: "需要 `Permission::Statistics` 或 `Permission::DevOps` 之一。",
};

const instituteToken: ApiBehaviorSpec = {
  name: "Institute Token",
  description: "依赖原始 Bearer Token 解析出的机构身份，而不是常规用户登录态。",
};

const internalHookAuth: ApiBehaviorSpec = {
  name: "Internal Hook Auth",
  description:
    "要求请求来自本机，并命中缓存中的一次性 `session` 与 `auth` 校验值。",
};

const gameAccess: ApiBehaviorSpec = {
  name: "game_access_required",
  description: "在比赛实体加载后检查当前用户是否可以进入该比赛上下文。",
};

const challengeAccess: ApiBehaviorSpec = {
  name: "challenge_access_required",
  description: "在比赛可访问基础上继续检查题目可见性、发布时间与队伍状态。",
};

const gameAdmin: ApiBehaviorSpec = {
  name: "game_admin_required",
  description: "要求当前用户拥有 `Permission::Game` 且属于比赛管理员列表。",
};

const prepareUserInfo: ApiBehaviorSpec = {
  name: "prepare_user_info",
  description: "将当前 token 对应的用户实体加载到上下文，供 handler 直接使用。",
};

const prepareInstitute: ApiBehaviorSpec = {
  name: "prepare_data!(institute)",
  description: "根据路径参数加载机构实体，并写入 tracing 上下文。",
};

const prepareUser: ApiBehaviorSpec = {
  name: "prepare_data!(user)",
  description: "根据路径参数加载目标用户实体，并写入 tracing 上下文。",
};

const prepareGame: ApiBehaviorSpec = {
  name: "prepare_data!(game)",
  description: "根据路径参数加载比赛实体，并写入 tracing 上下文。",
};

const prepareTeamInfo: ApiBehaviorSpec = {
  name: "prepare_team_info",
  description: "解析当前用户在目标比赛中的队伍上下文，结果可能为空。",
};

const prepareChallenge: ApiBehaviorSpec = {
  name: "prepare_data!(challenge)",
  description: "根据路径参数加载题目实体，并写入 tracing 上下文。",
};

const prepareTeam: ApiBehaviorSpec = {
  name: "prepare_data!(team)",
  description: "根据路径参数加载目标队伍实体，并写入 tracing 上下文。",
};

const prepareNotification: ApiBehaviorSpec = {
  name: "prepare_data!(notification)",
  description: "根据路径参数加载比赛通知实体，并写入 tracing 上下文。",
};

const prepareAudit: ApiBehaviorSpec = {
  name: "prepare_data!(audit)",
  description: "根据路径参数加载审核记录实体，并写入 tracing 上下文。",
};

export const zhMiddlewareCategories: MiddlewareCategorySpec[] = [
  {
    title: "认证与权限",
    description: "这些定义会在各个接口卡片的“认证行为”里重复引用。",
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
    title: "数据装载",
    description:
      "这些中间件负责把路径参数或当前用户上下文转换成可直接使用的实体。",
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

export const zhAccountGroups: ApiEndpointGroupSpec[] = [
  {
    title: "绑定码与个人资料",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/account/code",
        summary: "读取当前用户的短期绑定码。",
        auth: [verified],
        responses: [
          json(
            "200 OK",
            "未生成时可能返回 `null`，已生成时返回绑定码对象。",
            [
              field("code", "u64", "短期绑定码。", { required: true }),
              field("generate_at", "timestamp", "生成时间。", {
                required: true,
              }),
            ],
            '{"code":123456,"generate_at":1711987200}',
          ),
        ],
        errors: [
          err("401 / 403", "Basic + Verified", "需要已登录且通过邮箱验证。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/code",
        summary: "生成或覆盖当前用户的短期绑定码。",
        auth: [verified],
        responses: [
          json(
            "200 OK",
            "返回新的绑定码对象。",
            [
              field("code", "u64", "新的短期绑定码。", { required: true }),
              field("generate_at", "timestamp", "生成时间。", {
                required: true,
              }),
            ],
            '{"code":654321,"generate_at":1711987200}',
          ),
        ],
        errors: [
          err("401 / 403", "Basic + Verified", "需要已登录且通过邮箱验证。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/account/profile",
        summary: "获取当前登录用户的资料。",
        auth: [basic],
        data: [prepareUserInfo],
        responses: [
          json("200 OK", "返回当前用户模型。", [
            field("id", "i64", "用户 ID。"),
            field("account", "string", "登录账号。"),
            field("nickname", "string", "昵称。"),
            field("email", "string?", "邮箱。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic",
            "需要登录，且 token 对应用户必须能被正常加载。",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/account/profile",
        summary: "更新当前用户的公开资料。",
        auth: [basic],
        data: [prepareUserInfo],
        body: [
          json("application/json", "服务端只会采纳资料相关字段。", [
            field("nickname", "string", "新的昵称。"),
            field("email", "string", "新的邮箱。"),
            field("avatar", "string?", "头像地址。", { required: false }),
            field("description", "string?", "个人简介。", { required: false }),
          ]),
        ],
        responses: [
          emptyOk("空响应；资料已更新，必要时会重新进入邮箱验证流程。"),
        ],
        errors: [
          err("401 / 403", "Basic", "需要登录且当前用户可以被装载。"),
          err(
            "400",
            "邮箱缺失",
            "当流程要求邮箱但请求体没有提供可用邮箱时返回。",
          ),
          err("409", "邮箱冲突", "新邮箱已被其他账号占用。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/account/profile",
        summary: "删除当前用户账号。",
        auth: [basic],
        data: [prepareUserInfo],
        body: [
          json("application/json", "删除操作要求验证码。", [
            field("captcha_id", "string", "验证码 ID。", { required: true }),
            field("captcha_answer", "string", "验证码答案。", {
              required: true,
            }),
          ]),
        ],
        responses: [emptyOk("空响应；账号删除后会失效现有 token。")],
        errors: [
          err(
            "401 / 403",
            "Basic 或验证码失败",
            "需要登录，且验证码必须通过。",
          ),
          err("410", "验证码过期", "验证码缓存已失效。"),
          err(
            "403",
            "删除前置条件不满足",
            "唯一用户、自身仍在活跃比赛中等情况会被拒绝。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/account/query",
        summary: "消费一次性绑定码并返回对应用户。",
        auth: [publicAccess],
        query: [field("code", "u64", "一次性绑定码。", { required: true })],
        responses: [
          json("200 OK", "返回绑定码对应的用户扩展模型。", [
            field("id", "i64", "用户 ID。"),
            field("account", "string", "账号。"),
            field("nickname", "string", "昵称。"),
            field("institute_name", "string?", "院校名称。", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "404",
            "绑定码不存在",
            "缓存中没有该绑定码，或绑定码指向的用户已经不存在。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/query",
        summary: "把绑定码对应的用户绑定到当前机构 token。",
        auth: [instituteToken],
        query: [field("code", "u64", "一次性绑定码。", { required: true })],
        responses: [
          json(
            "200 OK / 208 Already Reported",
            "成功时返回更新后的用户；若已经绑定到同一机构则返回 208。",
            [
              field("id", "i64", "用户 ID。"),
              field("institute_id", "i64?", "绑定后的机构 ID。", {
                required: false,
              }),
              field("institute_name", "string?", "绑定后的机构名称。", {
                required: false,
              }),
            ],
          ),
        ],
        errors: [
          err(
            "403",
            "机构身份无效",
            "缺少原始 token，或 token 无法映射到机构。",
          ),
          err("404", "绑定码不存在", "绑定码已经失效，或用户不存在。"),
          err("409", "机构冲突", "该账号已经绑定到其他机构。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/account/query",
        summary: "解除绑定码对应用户与当前机构 token 的关系。",
        auth: [instituteToken],
        query: [field("code", "u64", "一次性绑定码。", { required: true })],
        responses: [
          json("200 OK", "返回解绑后的用户模型。", [
            field("id", "i64", "用户 ID。"),
            field("institute_id", "null", "机构绑定已被移除。"),
          ]),
        ],
        errors: [
          err(
            "403",
            "机构身份无效",
            "缺少原始 token，或 token 无法映射到机构。",
          ),
          err(
            "403",
            "机构不匹配",
            "用户属于其他机构，不能被当前机构 token 解绑。",
          ),
          err("404", "绑定码不存在", "绑定码已经失效，或用户不存在。"),
        ],
      },
    ],
  },
  {
    title: "验证与密码",
    items: [
      {
        method: "PATCH",
        uri: "${API_BASE}/account/verify",
        summary: "重新发送当前用户的验证邮件。",
        auth: [basic],
        data: [prepareUserInfo],
        responses: [emptyOk("空响应；新的验证邮件会被加入发送队列。")],
        errors: [
          err("401 / 403", "Basic", "需要登录且当前用户可以被装载。"),
          err("409", "已验证", "当前账号已经具备 `Verified` 权限。"),
          err("404", "邮箱缺失", "当前账号没有可用邮箱。"),
          err("429", "发送过于频繁", "邮箱发送频率超过限制。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/verify",
        summary: "消费邮件 token，为账号补上 `Verified` 权限。",
        auth: [publicAccess],
        body: [
          json("application/json", "验证邮件回调所需的参数。", [
            field("email", "string", "接收验证码的邮箱。", { required: true }),
            field("token", "string", "邮件里的验证 token。", {
              required: true,
            }),
          ]),
        ],
        responses: [
          emptyOk("空响应；成功后会失效旧 token，并为新权限续发登录态。"),
        ],
        errors: [
          err(
            "404",
            "token 不存在",
            "缓存中找不到该验证 token，或账号不存在。",
          ),
          err("400", "邮箱不匹配", "token 对应的邮箱与请求体不一致。"),
          err("409", "已验证", "用户已经拥有 `Verified` 权限。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/account/password",
        summary: "校验旧密码后更新当前用户密码。",
        auth: [basic],
        body: [
          json("application/json", "密码修改载荷。", [
            field("old_password", "string", "旧密码。", { required: true }),
            field("new_password", "string", "新密码。", { required: true }),
          ]),
        ],
        responses: [emptyOk("空响应；成功后会撤销当前用户的所有旧会话。")],
        errors: [
          err("401 / 403", "Basic", "需要登录。"),
          err("404", "用户不存在", "token 对应用户已经不存在。"),
          err("403", "旧密码错误", "旧密码校验失败。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/forgot",
        summary: "发起重置密码邮件流程。",
        auth: [publicAccess],
        body: [
          json("application/json", "只要求邮箱与验证码。", [
            field("email", "string", "待重置账号的邮箱。", { required: true }),
            field("captcha_id", "string", "验证码 ID。", { required: true }),
            field("captcha_answer", "string", "验证码答案。", {
              required: true,
            }),
          ]),
        ],
        responses: [emptyOk("空响应；即便账号不存在，也不会泄露存在性。")],
        errors: [
          err("410", "验证码过期", "验证码缓存已经失效。"),
          err("403", "验证码错误", "验证码答案不正确。"),
          err("429", "发送过于频繁", "邮箱发送频率超过限制。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/reset",
        summary: "使用邮件 token 与验证码重置密码。",
        auth: [publicAccess],
        body: [
          json("application/json", "密码重置载荷。", [
            field("email", "string", "邮箱。", { required: true }),
            field("password", "string", "新密码。", { required: true }),
            field("token", "string", "重置 token。", { required: true }),
            field("captcha_id", "string", "验证码 ID。", { required: true }),
            field("captcha_answer", "string", "验证码答案。", {
              required: true,
            }),
          ]),
        ],
        responses: [emptyOk("空响应；密码更新后会撤销旧会话。")],
        errors: [
          err("410", "验证码过期", "验证码缓存已经失效。"),
          err("403", "验证码错误", "验证码答案不正确。"),
          err(
            "404",
            "token 或用户不存在",
            "缓存中找不到重置 token，或用户不存在。",
          ),
          err("400", "邮箱不匹配", "token 绑定的邮箱与请求体不一致。"),
        ],
      },
    ],
  },
  {
    title: "登录与会话",
    items: [
      {
        method: "POST",
        uri: "${API_BASE}/account/login",
        summary: "使用账号或邮箱加密码登录，并签发新的会话 token。",
        auth: [publicAccess],
        body: [
          json(
            "application/json",
            "账号密码登录载荷。",
            [
              field("account", "string", "账号或邮箱。", { required: true }),
              field("password", "string", "密码。", { required: true }),
              field("captcha_id", "string", "验证码 ID。", { required: true }),
              field("captcha_answer", "string", "验证码答案。", {
                required: true,
              }),
            ],
            '{"account":"alice","password":"***","captcha_id":"pow-1","captcha_answer":"..."}',
          ),
        ],
        responses: [
          block(
            "200 OK",
            "空响应；新的登录态通过响应头中的 `Set-Token` 返回。",
          ),
        ],
        errors: [
          err("409", "已登录", "调用者已经带有有效登录态。"),
          err("410 / 403", "验证码失败", "验证码过期或答案不正确。"),
          err("403", "凭证无效", "账号被封禁，或账号密码校验失败。"),
          err("429", "冻结中", "该账号已经进入短期登录冻结窗口。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/register",
        summary: "创建本地账户并立即登录。",
        auth: [publicAccess],
        body: [
          json("application/json", "注册载荷。", [
            field("account", "string", "登录账号。", { required: true }),
            field("nickname", "string", "昵称。", { required: true }),
            field("email", "string", "邮箱。", { required: true }),
            field("password", "string", "密码。", { required: true }),
            field("captcha_id", "string", "验证码 ID。", { required: true }),
            field("captcha_answer", "string", "验证码答案。", {
              required: true,
            }),
          ]),
        ],
        responses: [
          block(
            "200 OK",
            "空响应；成功后会签发登录态，并可能异步发送验证邮件。",
          ),
        ],
        errors: [
          err("410 / 403", "验证码失败", "验证码过期或答案不正确。"),
          err("409", "账号冲突", "账号或邮箱已存在。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/logout",
        summary: "注销当前会话 token。",
        auth: [basic],
        responses: [emptyOk("空响应；当前 token 会立即失效。")],
        errors: [err("401 / 403", "Basic", "需要登录。")],
      },
    ],
  },
];

export const zhAccountCaptchaGroups: ApiEndpointGroupSpec[] = [
  {
    title: "验证码生成与校验",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/account/captcha/",
        summary: "生成网页端验证码挑战。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回脱敏后的验证码对象。", [
            field("id", "string", "验证码 ID。"),
            field("validator", "string", "验证器类型。"),
            field("challenge", "object", "前端需要展示或求解的挑战数据。"),
          ]),
        ],
        errors: [
          err(
            "500",
            "配置或生成失败",
            "验证码配置缺失，或生成 / 缓存过程失败。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/account/captcha/cli",
        summary: "生成 CLI / POW 场景使用的验证码挑战。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回脱敏后的 PoW 验证码对象。", [
            field("id", "string", "验证码 ID。"),
            field("challenge", "object", "PoW 挑战参数。"),
          ]),
        ],
        errors: [err("500", "生成失败", "验证码生成或缓存过程失败。")],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/captcha/",
        summary: "在运维场景中主动校验一个验证码答案。",
        auth: [permissionDevOps],
        body: [
          json("application/json", "验证码校验请求。", [
            field("id", "string", "验证码 ID。"),
            field("answer", "string", "验证码答案。"),
          ]),
        ],
        responses: [emptyOk("空响应；验证通过。")],
        errors: [
          err("401 / 403", "DevOps", "需要具备运维权限。"),
          err("410", "验证码过期", "验证码缓存已经失效。"),
          err("403", "验证码错误", "答案不正确。"),
        ],
      },
    ],
  },
];

export const zhAccountInstituteGroups: ApiEndpointGroupSpec[] = [
  {
    title: "机构管理",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/account/institute/",
        summary: "获取机构列表；管理员看到完整模型，普通调用者看到脱敏结果。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回机构数组。", [
            field("id", "i64", "机构 ID。"),
            field("name", "string", "机构名称。"),
          ]),
        ],
        errors: [err("500", "查询失败", "数据库查询异常时返回。")],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/institute/",
        summary: "创建机构记录。",
        auth: [permissionUser],
        body: [
          json("application/json", "机构模型。", [
            field("name", "string", "机构名称。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的机构模型。", [
            field("id", "i64", "机构 ID。"),
            field("name", "string", "机构名称。"),
          ]),
        ],
        errors: [err("401 / 403", "User", "需要用户管理权限。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/account/institute/{institute}",
        summary: "读取单个机构。",
        auth: [permissionUser],
        data: [prepareInstitute],
        responses: [
          json("200 OK", "返回机构模型。", [
            field("id", "i64", "机构 ID。"),
            field("name", "string", "机构名称。"),
          ]),
        ],
        errors: [
          err("401 / 403", "User", "需要用户管理权限。"),
          err("404 / 412", "机构不存在", "路径参数无效，或机构实体不存在。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/account/institute/{institute}",
        summary: "更新单个机构。",
        auth: [permissionUser],
        data: [prepareInstitute],
        body: [
          json("application/json", "机构模型。", [
            field("name", "string", "机构名称。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的机构模型。", [
            field("id", "i64", "机构 ID。"),
            field("name", "string", "机构名称。"),
          ]),
        ],
        errors: [
          err("401 / 403", "User", "需要用户管理权限。"),
          err("404 / 412", "机构不存在", "路径参数无效，或机构实体不存在。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/account/institute/{institute}",
        summary: "删除单个机构。",
        auth: [permissionUser],
        data: [prepareInstitute],
        responses: [emptyOk("空响应；机构已删除。")],
        errors: [
          err("401 / 403", "User", "需要用户管理权限。"),
          err("404 / 412", "机构不存在", "路径参数无效，或机构实体不存在。"),
        ],
      },
    ],
  },
];

export const zhAccountOauthGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Provider 管理",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/account/oauth/provider",
        summary: "获取可公开展示的 OAuth Provider 列表。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回 provider 数组，脚本字段会被脱敏。", [
            field("provider", "string", "provider 标识。"),
            field("name", "string", "展示名称。"),
          ]),
        ],
        errors: [err("500", "查询失败", "数据库查询异常时返回。")],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/oauth/provider",
        summary: "创建新的 OAuth Provider。",
        auth: [permissionUser, verified],
        data: [prepareUserInfo],
        body: [
          json("application/json", "完整 provider 模型。", [
            field("provider", "string", "provider 标识。"),
            field("name", "string", "展示名称。"),
            field("script", "string", "鉴权脚本。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回 provider 与 lint 结果。", [
            field("item", "object", "创建后的 provider。"),
            field("lint", "string?", "脚本 lint 错误文本。", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User + Verified",
            "需要用户管理权限且当前用户已验证。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/account/oauth/provider/{service}",
        summary: "读取单个 Provider 并返回 lint 结果。",
        auth: [permissionUser, verified],
        data: [prepareUserInfo],
        responses: [
          json("200 OK", "返回 provider 与 lint 结果。", [
            field("item", "object", "provider 模型。"),
            field("lint", "string?", "脚本 lint 错误文本。", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User + Verified",
            "需要用户管理权限且当前用户已验证。",
          ),
          err("404", "Provider 不存在", "数据库中找不到对应 provider。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/account/oauth/provider/{service}",
        summary: "更新单个 Provider，并让缓存脚本失效。",
        auth: [permissionUser, verified],
        data: [prepareUserInfo],
        body: [
          json("application/json", "完整 provider 模型。", [
            field("provider", "string", "provider 标识。"),
            field("script", "string", "新的鉴权脚本。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的 provider 与 lint 结果。", [
            field("item", "object", "provider 模型。"),
            field("lint", "string?", "脚本 lint 错误文本。", {
              required: false,
            }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "User + Verified",
            "需要用户管理权限且当前用户已验证。",
          ),
          err("404", "Provider 不存在", "数据库中找不到对应 provider。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/account/oauth/provider/{service}",
        summary: "删除单个 Provider。",
        auth: [permissionUser, verified],
        data: [prepareUserInfo],
        responses: [emptyOk("空响应；provider 已删除。")],
        errors: [
          err(
            "401 / 403",
            "User + Verified",
            "需要用户管理权限且当前用户已验证。",
          ),
          err("404", "Provider 不存在", "数据库中找不到对应 provider。"),
        ],
      },
    ],
  },
  {
    title: "绑定、登录与注册",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/account/oauth/bind",
        summary: "读取当前用户已绑定的 OAuth 身份。",
        auth: [verified],
        data: [prepareUserInfo],
        responses: [
          json("200 OK", "返回当前用户的 OAuth 扩展模型数组。", [
            field("id", "i64", "绑定记录 ID。"),
            field("provider", "string", "provider 标识。"),
            field("auth_key", "string", "provider 侧唯一标识。"),
          ]),
        ],
        errors: [err("401 / 403", "Verified", "需要已验证用户。")],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/oauth/bind",
        summary: "把当前登录用户绑定到一个 OAuth 身份。",
        auth: [verified],
        data: [prepareUserInfo],
        query: [
          field("service", "string", "provider 标识。", { required: true }),
          field(
            "...provider callback params",
            "query",
            "由具体 provider 脚本定义的回调参数。",
          ),
        ],
        responses: [emptyOk("空响应；绑定成功。")],
        errors: [
          err("401 / 403", "Verified", "需要已验证用户。"),
          err("400", "缺少 service", "没有提供 provider 标识。"),
          err(
            "404",
            "Provider 或 auth_key 不存在",
            "数据库里找不到 provider，或 provider 返回的数据缺少 `auth_key`。",
          ),
          err("409", "已绑定", "该 OAuth 身份已经被其他账号绑定。"),
          err("429", "尝试过于频繁", "绑定 / 解绑动作命中过快频率限制。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/account/oauth/bind",
        summary: "解绑当前用户的某个 OAuth 身份。",
        auth: [verified],
        data: [prepareUserInfo],
        query: [field("id", "i64", "绑定记录 ID。", { required: true })],
        responses: [emptyOk("空响应；解绑成功。")],
        errors: [
          err("401 / 403", "Verified", "需要已验证用户。"),
          err("404", "绑定不存在", "找不到对应的 OAuth 绑定记录。"),
          err(
            "403",
            "解绑被拒绝",
            "不属于当前用户，或机构接管的账号仍处在活跃比赛上下文中。",
          ),
          err("429", "尝试过于频繁", "绑定 / 解绑动作命中过快频率限制。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/oauth/login",
        summary: "用 provider 回调参数换取登录态，或返回一个临时注册 token。",
        auth: [publicAccess],
        query: [
          field("service", "string", "provider 标识。", { required: true }),
          field(
            "...provider callback params",
            "query",
            "由具体 provider 脚本定义。",
          ),
        ],
        responses: [
          json(
            "200 OK",
            "OAuth 身份已绑定时返回空对象，并通过 `Set-Token` 设置登录态。",
            [
              field("token", "null", "不会再返回临时 token。"),
              field("data", "null", "无需补充注册信息。"),
            ],
            '{"token":null,"data":null}',
          ),
          json(
            "201 Created",
            "OAuth 身份未绑定时返回临时注册 token 与 provider 返回数据。",
            [
              field("token", "string", "后续注册要用的临时 token。"),
              field("data", "object", "provider 返回的原始字段。"),
            ],
            '{"token":"temp-token","data":{"auth_key":"oauth-user"}}',
          ),
        ],
        errors: [
          err("400", "缺少 service", "没有提供 provider 标识。"),
          err(
            "404",
            "Provider 或用户不存在",
            "数据库里找不到 provider，或绑定记录指向的用户已经不存在。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/account/oauth/register",
        summary: "把临时 OAuth token 注册成本地账号，并立即完成绑定。",
        auth: [publicAccess],
        body: [
          json("application/json", "OAuth 补注册载荷。", [
            field("token", "string", "临时 OAuth token。", { required: true }),
            field("account", "string", "登录账号。", { required: true }),
            field("nickname", "string", "昵称。", { required: true }),
            field("email", "string", "邮箱。", { required: true }),
            field("password", "string", "密码。", { required: true }),
            field("captcha_id", "string", "验证码 ID。", { required: true }),
            field("captcha_answer", "string", "验证码答案。", {
              required: true,
            }),
          ]),
        ],
        responses: [
          block("200 OK", "空响应；成功后会设置登录态，并完成 OAuth 绑定。"),
        ],
        errors: [
          err("410 / 403", "验证码失败", "验证码过期或答案不正确。"),
          err("404", "临时 token 不存在", "OAuth 临时 token 已过期或不存在。"),
          err("409", "账号冲突", "账号或邮箱已被占用。"),
        ],
      },
    ],
  },
];

export const zhBulletinGroups: ApiEndpointGroupSpec[] = [
  {
    title: "公告列表与内容",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/bulletin/",
        summary: "分页获取公告列表。",
        auth: [publicAccess],
        query: [
          field("page", "u64?", "页码。", { required: false }),
          field("page_size", "u64?", "每页条数。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回分页结果。", [
            field("0", "article[]", "当前页公告数组。"),
            field("1", "u64", "总条数。"),
          ]),
        ],
        errors: [err("400", "查询参数无效", "分页参数无法解析时返回。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/bulletin/{article}",
        summary: "读取单条公告。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回公告扩展模型。", [
            field("id", "i64", "公告 ID。"),
            field("title", "string", "标题。"),
            field("content", "string", "正文。"),
          ]),
        ],
        errors: [
          err(
            "404",
            "公告不存在",
            "找不到文章，或文章存在但 `access_policy` 不是 Bulletin。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/bulletin/",
        summary: "创建公告。",
        auth: [permissionBulletin],
        body: [
          json("application/json", "公告文章模型。", [
            field("title", "string", "标题。"),
            field("content", "string", "正文。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的公告模型。", [
            field("id", "i64", "公告 ID。"),
            field("title", "string", "标题。"),
          ]),
        ],
        errors: [err("401 / 403", "Bulletin", "需要公告管理权限。")],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/bulletin/{article}",
        summary: "更新公告。",
        auth: [permissionBulletin],
        body: [
          json("application/json", "公告文章模型。", [
            field("title", "string", "标题。"),
            field("content", "string", "正文。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的公告模型。", [
            field("id", "i64", "公告 ID。"),
            field("title", "string", "标题。"),
          ]),
        ],
        errors: [err("401 / 403", "Bulletin", "需要公告管理权限。")],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/bulletin/{article}",
        summary: "删除公告。",
        auth: [permissionBulletin],
        responses: [emptyOk("空响应；公告已删除。")],
        errors: [err("401 / 403", "Bulletin", "需要公告管理权限。")],
      },
    ],
  },
];

export const zhCalendarGroups: ApiEndpointGroupSpec[] = [
  {
    title: "日历事件",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/calendar/",
        summary: "按时间范围查询日历事件。",
        auth: [publicAccess],
        query: [
          field("start_time", "timestamp", "查询起始时间。", {
            required: true,
          }),
          field("end_time", "timestamp", "查询结束时间。", { required: true }),
        ],
        responses: [
          json("200 OK", "返回命中的日历事件数组。", [
            field("id", "i64", "事件 ID。"),
            field("name", "string", "事件名称。"),
          ]),
        ],
        errors: [err("400", "查询参数无效", "时间戳无法解析时返回。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/calendar/{calendar}",
        summary: "读取单个日历事件。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回带 reporter 信息的事件模型。", [
            field("id", "i64", "事件 ID。"),
            field("name", "string", "事件名称。"),
            field("intro", "string?", "简介。", { required: false }),
          ]),
        ],
        errors: [err("404", "事件不存在", "数据库里找不到对应事件。")],
      },
      {
        method: "POST",
        uri: "${API_BASE}/calendar/",
        summary: "创建日历事件。",
        auth: [permissionCalendar],
        body: [
          json("application/json", "事件模型。", [
            field("name", "string", "事件名称。"),
            field("start_at", "timestamp", "开始时间。"),
            field("end_at", "timestamp", "结束时间。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的事件模型。", [
            field("id", "i64", "事件 ID。"),
            field("reporter_id", "i64?", "创建者 ID。", { required: false }),
          ]),
        ],
        errors: [err("401 / 403", "Calendar", "需要日历管理权限。")],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/calendar/{calendar}",
        summary: "更新日历事件。",
        auth: [permissionCalendar],
        body: [
          json("application/json", "事件模型。", [
            field("name", "string", "事件名称。"),
            field("start_at", "timestamp", "开始时间。"),
            field("end_at", "timestamp", "结束时间。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的事件模型。", [
            field("id", "i64", "事件 ID。"),
          ]),
        ],
        errors: [err("401 / 403", "Calendar", "需要日历管理权限。")],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/calendar/{calendar}",
        summary: "删除日历事件。",
        auth: [permissionCalendar],
        responses: [emptyOk("空响应；事件已删除。")],
        errors: [err("401 / 403", "Calendar", "需要日历管理权限。")],
      },
    ],
  },
];

export const zhClusterGroups: ApiEndpointGroupSpec[] = [
  {
    title: "默认集群配置",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/cluster/config",
        summary: "读取集群配置 / 状态快照。",
        auth: [basicVerified, permissionDevOps],
        responses: [
          json("200 OK", "返回集群配置对象。", [
            field("...", "object", "由集群后端返回的配置内容。"),
          ]),
        ],
        errors: [
          err("401 / 403", "DevOps", "需要已登录、已验证且具备运维权限。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/cluster/node",
        summary: "读取当前已知的集群节点列表。",
        auth: [basicVerified, permissionDevOps],
        responses: [
          json("200 OK", "返回节点数组。", [
            field("...", "node[]", "节点模型数组。"),
          ]),
        ],
        errors: [
          err("401 / 403", "DevOps", "需要已登录、已验证且具备运维权限。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/cluster/node-selector",
        summary: "设置平台级默认节点选择器。",
        auth: [basicVerified, permissionDevOps],
        body: [
          json("application/json", "节点选择器载荷。", [
            field("node_selector", "string", "调度到节点时使用的 selector。"),
          ]),
        ],
        responses: [emptyOk("空响应；默认节点选择器已更新。")],
        errors: [
          err("401 / 403", "DevOps", "需要已登录、已验证且具备运维权限。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/cluster/node-selector",
        summary: "清空平台级默认节点选择器。",
        auth: [basicVerified, permissionDevOps],
        responses: [emptyOk("空响应；默认节点选择器已清空。")],
        errors: [
          err("401 / 403", "DevOps", "需要已登录、已验证且具备运维权限。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/cluster/traffic",
        summary: "保存并 lint 平台级默认流量脚本。",
        auth: [basicVerified, permissionDevOps],
        body: [
          json("application/json", "流量脚本载荷。", [
            field("traffic", "string", "流量映射脚本。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回 lint 结果。", [
            field("lint", "DiagnosticMarker[]", "脚本 lint 诊断结果。"),
          ]),
        ],
        errors: [
          err("401 / 403", "DevOps", "需要已登录、已验证且具备运维权限。"),
          err(
            "404",
            "Traffic Mapper 不存在",
            "当前环境没有启用 traffic mapper。",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/cluster/traffic",
        summary: "清空平台级默认流量脚本。",
        auth: [basicVerified, permissionDevOps],
        responses: [emptyOk("空响应；默认流量脚本已清空。")],
        errors: [
          err("401 / 403", "DevOps", "需要已登录、已验证且具备运维权限。"),
          err(
            "404",
            "Traffic Mapper 不存在",
            "当前环境没有启用 traffic mapper。",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/cluster/lifecycle",
        summary: "保存并 lint 平台级默认生命周期脚本。",
        auth: [basicVerified, permissionDevOps],
        body: [
          json("application/json", "生命周期脚本载荷。", [
            field("lifecycle", "string", "生命周期脚本。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回 lint 结果。", [
            field("lint", "DiagnosticMarker[]", "脚本 lint 诊断结果。"),
          ]),
        ],
        errors: [
          err("401 / 403", "DevOps", "需要已登录、已验证且具备运维权限。"),
          err(
            "404",
            "Lifecycle Mapper 不存在",
            "当前环境没有启用 lifecycle mapper。",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/cluster/lifecycle",
        summary: "清空平台级默认生命周期脚本。",
        auth: [basicVerified, permissionDevOps],
        responses: [emptyOk("空响应；默认生命周期脚本已清空。")],
        errors: [
          err("401 / 403", "DevOps", "需要已登录、已验证且具备运维权限。"),
          err(
            "404",
            "Lifecycle Mapper 不存在",
            "当前环境没有启用 lifecycle mapper。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/cluster/calmdown",
        summary: "读取当前用户的集群冷静期时间戳。",
        auth: [basicVerified],
        responses: [
          json(
            "200 OK",
            "返回时间戳或 `null`。",
            [
              field(
                "timestamp",
                "i64 | null",
                "当前用户在 cluster 命名空间下的冷静期记录。",
              ),
            ],
            "null",
          ),
        ],
        errors: [
          err("401 / 403", "Basic + Verified", "需要已登录且完成邮箱验证。"),
        ],
      },
    ],
  },
];

export const zhClusterRegistryGroups: ApiEndpointGroupSpec[] = [
  {
    title: "镜像仓库代理",
    items: [
      {
        method: "ANY",
        uri: "${API_BASE}/cluster/registry/",
        summary: "代理 Docker Registry 根路径请求。",
        auth: [basicVerified, permissionGame],
        responses: [block("upstream", "返回上游 Registry 的原始响应。")],
        errors: [
          err(
            "401 / 403",
            "Permission::Game",
            "需要已登录、已验证且具备比赛级管理权限。",
          ),
          err(
            "412",
            "Registry 未启用",
            "当前实例没有配置可用的 Registry 后端。",
          ),
          err("400", "路径无效", "请求无法映射到合法的 Registry `v2` 路径。"),
        ],
      },
      {
        method: "ANY",
        uri: "${API_BASE}/cluster/registry/{*path}",
        summary: "代理 Docker Registry 子路径，同时校验 repo / game 访问范围。",
        auth: [basicVerified, permissionGame],
        query: [
          field(
            "...upstream query",
            "query",
            "原样透传给上游 Registry 的查询参数。",
          ),
        ],
        body: [
          block(
            "proxy body",
            "请求体与 content type 会原样透传给上游 Registry。",
          ),
        ],
        responses: [
          block("upstream", "返回上游 Registry 的原始状态码、响应头和响应体。"),
        ],
        errors: [
          err(
            "401 / 403",
            "Permission::Game",
            "需要已登录、已验证且具备比赛级管理权限。",
          ),
          err(
            "403",
            "Repo 访问被拒绝",
            "非 DevOps 调用者只能访问自己管理的比赛镜像命名空间。",
          ),
          err("404", "比赛不存在", "路径映射出的 repo 无法对应到真实比赛。"),
          err(
            "412 / 400",
            "Registry 不可用",
            "Registry 未启用，或代理请求构造失败。",
          ),
        ],
      },
    ],
  },
];

export const zhEventGroups: ApiEndpointGroupSpec[] = [
  {
    title: "比赛事件流",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/event/connect",
        summary: "升级到比赛事件 WebSocket。",
        auth: [publicAccess],
        query: [
          field("game_id", "i64", "比赛 ID。", { required: true }),
          field("token", "string", "比赛级事件 token。", { required: true }),
          field("client", "string?", "客户端标识。", { required: false }),
        ],
        responses: [
          block(
            "101 Switching Protocols",
            "成功时升级为 WebSocket，并开始推送比赛事件。",
          ),
        ],
        errors: [
          err("403", "token 无效", "`game_id` 与 query `token` 不匹配。"),
        ],
      },
    ],
  },
];

export const zhMediaGroups: ApiEndpointGroupSpec[] = [
  {
    title: "媒体读取与上传",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/media/",
        summary: "按 hash 读取媒体文件流。",
        auth: [publicAccess],
        query: [field("hash", "string", "媒体哈希。", { required: true })],
        responses: [
          block(
            "200 stream",
            "直接返回原始文件流，并附带正确的 `Content-Type` 与 CSP。",
          ),
        ],
        errors: [
          err("403", "防盗链拦截", "当前请求 Host 不在允许来源列表中。"),
          err("404", "媒体不存在", "数据库中找不到对应 hash。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/media/",
        summary: "上传单个媒体文件，并可选生成缩略图。",
        auth: [basicVerified],
        query: [
          field("thumbnail", "bool?", "是否生成 128px 缩略图。", {
            required: false,
          }),
        ],
        body: [
          block(
            "multipart/form-data",
            "只会消费 multipart 中的第一个文件字段。",
          ),
        ],
        responses: [
          json("200 OK", "返回媒体模型。", [
            field("id", "i64", "媒体 ID。"),
            field("hash", "string", "媒体哈希。"),
            field("uploader_id", "i64", "上传者 ID。"),
          ]),
        ],
        errors: [
          err("401 / 403", "Basic + Verified", "需要已登录且完成邮箱验证。"),
          err("429", "上传额度不足", "当前用户超出媒体上传限额。"),
          err("400", "上传体无效", "multipart 解析失败，或没有上传任何文件。"),
        ],
      },
    ],
  },
];

export const zhPlatformGroups: ApiEndpointGroupSpec[] = [
  {
    title: "公共信息",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/platform/info",
        summary: "获取脱敏后的服务端配置。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回适合前端公开消费的服务端配置。", [
            field("external_domain", "string", "对外域名。", {
              required: false,
            }),
            field("api_base_path", "string", "API 前缀。", { required: false }),
          ]),
        ],
        errors: [err("500", "配置缺失", "服务端配置缺失或读取失败时返回。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/auth",
        summary: "获取脱敏后的认证配置。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回脱敏后的 auth config。", [
            field("buffer_time", "i64", "token buffer 时间。", {
              required: false,
            }),
            field("expires_time", "i64", "token 过期时间。", {
              required: false,
            }),
          ]),
        ],
        errors: [err("500", "Auth 配置缺失", "当前实例没有可用的认证配置。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/version",
        summary: "获取当前版本字符串。",
        auth: [publicAccess],
        responses: [
          block("200 OK", "返回 JSON 字符串形式的版本号。", '"3.8.0"'),
        ],
        errors: [err("500", "版本缺失", "版本元信息不可用时返回。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/license",
        summary: "获取许可证元信息与完整文本。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回许可证对象。", [
            field("spdx_id", "string", "SPDX 标识。"),
            field("name", "string", "许可证名称。"),
            field("content", "string", "完整许可证文本。"),
          ]),
        ],
        errors: [
          err("500", "许可证读取失败", "嵌入式许可证内容不可用时返回。"),
        ],
      },
    ],
  },
  {
    title: "配置、统计与日志",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/platform/config",
        summary: "读取完整平台配置。",
        auth: [permissionDevOps],
        responses: [
          json("200 OK", "返回完整 config 模型。", [
            field("...", "config::Model", "完整配置对象。"),
          ]),
        ],
        errors: [err("401 / 403", "DevOps", "需要平台运维权限。")],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/platform/config",
        summary: "更新完整平台配置并清理缓存。",
        auth: [permissionDevOps],
        body: [
          json("application/json", "完整 config 模型。", [
            field("...", "config::Model", "完整配置对象。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的 config 模型。", [
            field("...", "config::Model", "更新后的配置对象。"),
          ]),
        ],
        errors: [err("401 / 403", "DevOps", "需要平台运维权限。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/statistics",
        summary: "获取平台级用户、比赛、题目与提交统计。",
        auth: [statisticsOrDevOps],
        responses: [
          json("200 OK", "返回聚合统计对象。", [
            field("users", "object", "用户统计。"),
            field("institutes", "institute[]", "机构列表。"),
            field("games", "game[]", "比赛统计。"),
            field("submissions", "object", "提交统计。"),
            field("challenges", "object", "题目统计。"),
          ]),
        ],
        errors: [
          err("401 / 403", "Statistics | DevOps", "需要统计或运维权限。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/logs",
        summary: "列出日志文件，或直接下载指定日志。",
        auth: [statisticsOrDevOps],
        query: [
          field("file", "string?", "为空时列目录，指定时返回文件流。", {
            required: false,
          }),
        ],
        responses: [
          json(
            "200 OK",
            "不带 `file` 时返回文件名数组。",
            [field("0", "string", "日志文件名。")],
            '["server.log","audit.log"]',
          ),
          block("200 stream", "带 `file` 时直接返回日志文件流。"),
        ],
        errors: [
          err("401 / 403", "Statistics | DevOps", "需要统计或运维权限。"),
          err("500", "日志配置缺失", "logging config 不存在。"),
          err(
            "404",
            "文件不存在或越界",
            "指定文件不存在，或路径试图逃逸日志目录。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/platform/logs/query",
        summary: "在时间窗口内查询日志内容，或把查询转发给 VictoriaLogs。",
        auth: [statisticsOrDevOps],
        query: [
          field("started_at", "timestamp", "起始时间。", { required: true }),
          field("ended_at", "timestamp", "结束时间。", { required: true }),
          field("limit", "usize?", "返回条数上限。", { required: false }),
          field("level", "string?", "日志级别过滤。", { required: false }),
          field("trace", "string?", "trace ID。", { required: false }),
          field("from", "string?", "来源过滤。", { required: false }),
          field("account", "string?", "账号过滤。", { required: false }),
          field("query", "string?", "原始查询表达式。", { required: false }),
        ],
        responses: [
          block("upstream", "返回上游日志系统的原始响应内容与 content type。"),
        ],
        errors: [
          err("401 / 403", "Statistics | DevOps", "需要统计或运维权限。"),
          err("500", "日志配置缺失", "logging config 不存在。"),
          err(
            "412",
            "VictoriaLogs 未启用",
            "当前实例没有启用 VictoriaLogs 查询后端。",
          ),
          err("500", "代理失败", "对日志后端的代理请求失败。"),
        ],
      },
    ],
  },
];

export const zhRpcGroups: ApiEndpointGroupSpec[] = [
  {
    title: "字符串工具",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/rpc/string/deunicode",
        summary: "把输入文本转成 ASCII 友好的 slug 形式。",
        auth: [publicAccess],
        query: [
          field("text", "string", "原始文本。", { required: true }),
          field("keep_case", "bool?", "是否保留大小写。", { required: false }),
        ],
        responses: [block("200 OK", "返回纯文本字符串。", '"moe_ctf_2026"')],
        errors: [
          err("400", "查询参数无效", "缺少 `text` 或 query 无法解析时返回。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/rpc/string/leet",
        summary: "把输入文本转成 leetspeak。",
        auth: [publicAccess],
        query: [field("text", "string", "原始文本。", { required: true })],
        responses: [block("200 OK", "返回纯文本字符串。", '"m03_ctf"')],
        errors: [
          err("400", "查询参数无效", "缺少 `text` 或 query 无法解析时返回。"),
        ],
      },
    ],
  },
];

export const zhTrafficGroups: ApiEndpointGroupSpec[] = [
  {
    title: "实例流量桥接",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/traffic/{token}",
        summary: "升级到 WebSocket，并把流量桥接到题目实例端口。",
        auth: [publicAccess],
        query: [field("port", "u16", "目标实例端口。", { required: true })],
        responses: [
          block(
            "101 Switching Protocols",
            "成功时升级为 WebSocket，随后由后端异步完成流量转发。",
          ),
        ],
        errors: [
          err("400", "参数无效", "缺少 `port` 或 query 无法解析时返回。"),
        ],
      },
      {
        method: "OPTIONS",
        uri: "${API_BASE}/traffic/{token}",
        summary: "简单探活接口。",
        auth: [publicAccess],
        responses: [block("200 OK", "返回纯文本 `pong`。", '"pong"')],
        errors: [err("500", "探活失败", "正常情况下不会触发显式错误。")],
      },
    ],
  },
];

export const zhUserGroups: ApiEndpointGroupSpec[] = [
  {
    title: "用户列表与资料",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/user/",
        summary:
          "分页获取用户列表；管理员看到完整模型，普通调用者看到脱敏结果。",
        auth: [publicAccess],
        query: [
          field("page", "u64?", "页码。", { required: false }),
          field("page_size", "u64?", "每页条数。", { required: false }),
          field("order", "string?", "排序字段。", { required: false }),
          field("filter", "string?", "关键字过滤。", { required: false }),
          field("institute_id", "i64?", "机构过滤。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回分页结果。", [
            field("0", "user[]", "用户数组。"),
            field("1", "u64", "总条数。"),
          ]),
        ],
        errors: [err("400", "查询参数无效", "分页或过滤参数无法解析时返回。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/user/{user}",
        summary:
          "读取单个用户；管理员或本人得到完整数据，其余调用者得到脱敏结果。",
        auth: [publicAccess],
        data: [prepareUser],
        responses: [
          json("200 OK", "返回用户扩展模型或脱敏模型。", [
            field("id", "i64", "用户 ID。"),
            field("account", "string", "账号。"),
            field("nickname", "string", "昵称。"),
          ]),
        ],
        errors: [
          err("404 / 412", "用户不存在", "路径参数无效，或目标用户不存在。"),
          err(
            "404",
            "隐藏用户不可见",
            "目标用户处于隐藏状态且调用者既不是本人也不是管理员。",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/user/{user}",
        summary: "管理员更新用户模型，并撤销该用户现有会话。",
        auth: [permissionUser],
        data: [prepareUser],
        body: [
          json("application/json", "完整 user 模型。", [
            field("account", "string", "账号。"),
            field("nickname", "string", "昵称。"),
            field("permissions", "Permission[]", "权限集合。"),
            field("hidden", "bool", "是否隐藏。"),
            field("banned", "bool", "是否封禁。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的用户模型。", [
            field("id", "i64", "用户 ID。"),
            field("account", "string", "账号。"),
          ]),
        ],
        errors: [
          err("401 / 403", "User", "需要用户管理权限。"),
          err("404 / 412", "用户不存在", "路径参数无效，或目标用户不存在。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/user/{user}",
        summary: "管理员删除用户，并撤销其现有会话。",
        auth: [permissionUser],
        data: [prepareUser],
        responses: [
          json("200 OK", "返回被删除的用户模型。", [
            field("id", "i64", "用户 ID。"),
            field("account", "string", "账号。"),
          ]),
        ],
        errors: [
          err("401 / 403", "User", "需要用户管理权限。"),
          err("404 / 412", "用户不存在", "路径参数无效，或目标用户不存在。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/user/{user}/team",
        summary: "获取目标用户参加过的队伍列表。",
        auth: [publicAccess],
        data: [prepareUser],
        responses: [
          json("200 OK", "返回脱敏后的队伍数组。", [
            field("id", "i64", "队伍 ID。"),
            field("name", "string", "队伍名称。"),
          ]),
        ],
        errors: [
          err("404 / 412", "用户不存在", "路径参数无效，或目标用户不存在。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/user/{user}/stats",
        summary: "获取目标用户在平台上的提交统计概览。",
        auth: [publicAccess],
        data: [prepareUser],
        responses: [
          json("200 OK", "返回用户提交统计对象。", [
            field("total", "u64", "总提交数。"),
            field("correct", "u64", "正确提交数。"),
            field("challenges", "u64", "参与题目数。"),
          ]),
        ],
        errors: [
          err("404 / 412", "用户不存在", "路径参数无效，或目标用户不存在。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/user/{user}/oauth",
        summary: "获取目标用户的 OAuth 绑定列表。",
        auth: [permissionUser],
        data: [prepareUser],
        responses: [
          json("200 OK", "返回 OAuth 绑定扩展模型数组。", [
            field("id", "i64", "绑定记录 ID。"),
            field("provider", "string", "provider 标识。"),
          ]),
        ],
        errors: [
          err("401 / 403", "User", "需要用户管理权限。"),
          err("404 / 412", "用户不存在", "路径参数无效，或目标用户不存在。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/user/{user}/ip",
        summary: "获取目标用户关联的 IP 记录。",
        auth: [permissionUser],
        data: [prepareUser],
        responses: [
          json("200 OK", "返回 IP 记录数组。", [
            field("ip", "string", "IP 地址。"),
            field("created_at", "timestamp", "记录时间。"),
          ]),
        ],
        errors: [
          err("401 / 403", "User", "需要用户管理权限。"),
          err("404 / 412", "用户不存在", "路径参数无效，或目标用户不存在。"),
        ],
      },
    ],
  },
];

export const zhWikiGroups: ApiEndpointGroupSpec[] = [
  {
    title: "Wiki 树与文章",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/wiki/",
        summary: "获取 Wiki 目录树，命中缓存时直接返回缓存结果。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回 Wiki 目录树。", [
            field("id", "i64", "文章 ID。"),
            field("title", "string", "标题。"),
            field("children", "article[]?", "子节点。", { required: false }),
          ]),
        ],
        errors: [err("500", "查询失败", "数据库或缓存不可用时返回。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/wiki/{article}",
        summary: "读取单篇 Wiki 文章。",
        auth: [publicAccess],
        responses: [
          json("200 OK", "返回 Wiki 文章扩展模型。", [
            field("id", "i64", "文章 ID。"),
            field("title", "string", "标题。"),
            field("content", "string", "正文。"),
          ]),
        ],
        errors: [err("404", "Wiki 不存在", "数据库里找不到对应文章。")],
      },
      {
        method: "POST",
        uri: "${API_BASE}/wiki/",
        summary: "创建 Wiki 文章，并清理目录树缓存。",
        auth: [permissionWiki],
        body: [
          json("application/json", "Wiki 文章模型。", [
            field("title", "string", "标题。"),
            field("content", "string", "正文。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的 Wiki 文章模型。", [
            field("id", "i64", "文章 ID。"),
            field("title", "string", "标题。"),
          ]),
        ],
        errors: [err("401 / 403", "Wiki", "需要 Wiki 管理权限。")],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/wiki/{article}",
        summary: "更新 Wiki 文章，并清理目录树缓存。",
        auth: [permissionWiki],
        body: [
          json("application/json", "Wiki 文章模型。", [
            field("title", "string", "标题。"),
            field("content", "string", "正文。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的 Wiki 文章模型。", [
            field("id", "i64", "文章 ID。"),
            field("title", "string", "标题。"),
          ]),
        ],
        errors: [err("401 / 403", "Wiki", "需要 Wiki 管理权限。")],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/wiki/{article}",
        summary: "删除 Wiki 文章，并清理目录树缓存。",
        auth: [permissionWiki],
        responses: [emptyOk("空响应；文章已删除。")],
        errors: [err("401 / 403", "Wiki", "需要 Wiki 管理权限。")],
      },
    ],
  },
];

export const zhGameGroups: ApiEndpointGroupSpec[] = [
  {
    title: "核心对象与文档",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/",
        summary: "分页获取比赛列表，并按调用者权限过滤隐藏比赛。",
        auth: [guestAware],
        query: [
          field("page", "u64?", "页码。", { required: false }),
          field("page_size", "u64?", "每页条数。", { required: false }),
          field("host_type", "string?", "比赛类型过滤。", { required: false }),
          field("weight", "string?", "权重过滤。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回分页结果。", [
            field("0", "game[]", "比赛数组。"),
            field("1", "u64", "总条数。"),
          ]),
        ],
        errors: [err("400", "查询参数无效", "分页或过滤参数无法解析时返回。")],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/",
        summary: "创建比赛并分配底层 bucket。",
        auth: [permissionHost],
        body: [
          json("application/json", "完整比赛模型。", [
            field("...", "game::Model", "完整比赛配置对象。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的比赛模型。", [
            field("id", "i64", "比赛 ID。"),
            field("name", "string", "比赛名称。"),
          ]),
        ],
        errors: [err("401 / 403", "Host", "需要创建比赛的 Host 权限。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}",
        summary: "读取单个比赛；非管理员会得到脱敏视图。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "返回比赛模型或脱敏模型。", [
            field("id", "i64", "比赛 ID。"),
            field("name", "string", "比赛名称。"),
            field("hidden", "bool", "是否隐藏。"),
          ]),
        ],
        errors: [
          err("404 / 412", "比赛不存在", "路径参数无效，或对应比赛不存在。"),
          err("404", "隐藏比赛不可见", "非管理员访问隐藏比赛时返回。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}",
        summary: "更新比赛配置，并同步 bucket / 事件相关状态。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "完整比赛模型。", [
            field("...", "game::Model", "完整比赛配置对象。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的比赛模型。", [
            field("id", "i64", "比赛 ID。"),
            field("name", "string", "比赛名称。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err(
            "404 / 412",
            "比赛或 bucket 不存在",
            "比赛不存在，或底层 bucket 无法使用。",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}",
        summary: "删除比赛与底层 bucket。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("force", "bool?", "是否强制删除仍有题目的比赛。", {
            required: false,
          }),
        ],
        responses: [emptyOk("空响应；比赛已删除。")],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("412", "仍有题目", "未开启 `force=true` 且比赛中仍然存在题目。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/doc/{doc}",
        summary: "读取比赛文档，`doc` 仅支持 `readme` / `training` / `rules`。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          block("200 OK", "返回 JSON 字符串形式的文档正文。", '"# Readme"'),
        ],
        errors: [
          err("400", "文档类型无效", "`doc` 不是允许的三种值之一。"),
          err(
            "404 / 412",
            "比赛或 bucket 不存在",
            "比赛不存在，或 bucket 不可用。",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/doc/{doc}",
        summary: "覆盖保存指定比赛文档。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/json string",
            "直接接收字符串正文，而不是对象封装。",
            '"# New Readme"',
          ),
        ],
        responses: [
          block("200 OK", "返回保存后的 JSON 字符串正文。", '"# New Readme"'),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("400", "文档类型无效", "`doc` 不是允许的三种值之一。"),
          err(
            "404 / 412",
            "比赛或 bucket 不存在",
            "比赛不存在，或 bucket 不可用。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/introduction",
        summary: "旧版简介读取入口，会永久重定向到 `doc/readme`。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          block(
            "308 Permanent Redirect",
            "返回重定向响应，`Location` 指向 `doc/readme`。",
          ),
        ],
        errors: [
          err("404 / 412", "比赛不存在", "比赛不存在时无法生成重定向目标。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/introduction",
        summary: "旧版兼容写入口，最终仍然落到 `readme`。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/json string",
            "可以直接提交字符串正文。",
            '"# New Readme"',
          ),
          json(
            "application/json object",
            "也兼容旧版 `{ content }` 写法。",
            [field("content", "string | null", "新的简介正文。")],
            '{"content":"# New Readme"}',
          ),
        ],
        responses: [
          block("200 OK", "返回保存后的 JSON 字符串正文。", '"# New Readme"'),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err(
            "400",
            "载荷无效",
            "既不是字符串，也不是合法的 `{ content }` 对象。",
          ),
          err(
            "404 / 412",
            "比赛或 bucket 不存在",
            "比赛不存在，或 bucket 不可用。",
          ),
        ],
      },
    ],
  },
  {
    title: "管理员操作",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/administrator",
        summary: "获取比赛管理员列表。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "返回管理员用户数组。", [
            field("id", "i64", "用户 ID。"),
            field("account", "string", "账号。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/administrator",
        summary: "整体替换比赛管理员 ID 列表。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json(
            "application/json",
            "管理员用户 ID 数组。",
            [field("0", "i64", "管理员用户 ID。")],
            "[1,2,3]",
          ),
        ],
        responses: [
          json("200 OK", "返回更新后的比赛模型。", [
            field("id", "i64", "比赛 ID。"),
            field("admins", "i64[]", "新的管理员列表。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/device",
        summary: "获取当前接入事件流的客户端设备列表。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "返回设备数组。", [
            field("client", "string", "客户端标识。"),
            field("address", "string", "客户端地址。"),
            field("connected_at", "timestamp", "连接时间。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/token",
        summary: "重置比赛事件 token。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "返回更新后的比赛模型。", [
            field("id", "i64", "比赛 ID。"),
            field("token", "string?", "新的比赛 token。", { required: false }),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/submission",
        summary: "分页获取比赛提交记录。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("page", "u64?", "页码。", { required: false }),
          field("page_size", "u64?", "每页条数。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回分页提交结果。", [
            field("0", "submission[]", "提交数组。"),
            field("1", "u64", "总条数。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("400", "查询参数无效", "分页参数无法解析时返回。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/audit/",
        summary: "分页获取比赛审核消息。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("page", "u64?", "页码。", { required: false }),
          field("page_size", "u64?", "每页条数。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回分页审核结果。", [
            field("0", "audit[]", "审核数组。"),
            field("1", "u64", "总条数。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("400", "查询参数无效", "分页参数无法解析时返回。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/audit/{audit}",
        summary: "更新单条审核记录。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareAudit],
        body: [
          json("application/json", "完整 audit 模型。", [
            field("...", "audit::Model", "审核记录对象。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的审核记录。", [
            field("id", "i64", "审核记录 ID。"),
            field("state", "string", "新的审核状态。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err(
            "404 / 412",
            "审核记录不存在",
            "路径参数无效，或审核记录不存在。",
          ),
        ],
      },
    ],
  },
  {
    title: "运行时脚本与节点选择器",
    items: [
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/traffic",
        summary: "保存并 lint 比赛级流量脚本。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "流量脚本载荷。", [
            field("traffic", "string", "流量映射脚本。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回 lint 结果。", [
            field("lint", "DiagnosticMarker[]", "脚本 lint 结果。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err(
            "404",
            "Traffic Mapper 不存在",
            "当前环境没有启用 traffic mapper。",
          ),
          err(
            "404 / 412",
            "比赛或 bucket 不存在",
            "比赛不存在，或 bucket 不可用。",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/traffic",
        summary: "清空比赛级流量脚本。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("空响应；流量脚本已清空。")],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err(
            "404",
            "Traffic Mapper 不存在",
            "当前环境没有启用 traffic mapper。",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/lifecycle",
        summary: "保存并 lint 比赛级生命周期脚本。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "生命周期脚本载荷。", [
            field("lifecycle", "string", "生命周期脚本。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回 lint 结果。", [
            field("lint", "DiagnosticMarker[]", "脚本 lint 结果。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err(
            "404",
            "Lifecycle Mapper 不存在",
            "当前环境没有启用 lifecycle mapper。",
          ),
          err(
            "404 / 412",
            "比赛或 bucket 不存在",
            "比赛不存在，或 bucket 不可用。",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/lifecycle",
        summary: "清空比赛级生命周期脚本。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("空响应；生命周期脚本已清空。")],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err(
            "404",
            "Lifecycle Mapper 不存在",
            "当前环境没有启用 lifecycle mapper。",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/node-selector",
        summary: "设置比赛级默认节点选择器。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "节点选择器载荷。", [
            field("node_selector", "string", "比赛实例调度时使用的 selector。"),
          ]),
        ],
        responses: [block("200 OK", "返回更新后的节点选择器字符串。")],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/node-selector",
        summary: "清空比赛级默认节点选择器。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("空响应；节点选择器已清空。")],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
    ],
  },
  {
    title: "Git 仓库访问",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/repo/",
        summary: "浏览比赛仓库路径索引；索引缺失时可能先返回 202。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [field("path", "string?", "仓库内路径。", { required: false })],
        responses: [
          json(
            "200 OK / 202 Accepted",
            "返回路径索引数组；首次索引构建时可能返回 202 与空数组。",
            [field("path", "string", "索引路径。", { required: false })],
          ),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err(
            "404 / 412",
            "比赛或 bucket 不存在",
            "比赛不存在，或 bucket 不可用。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/repo/{repo}/info/refs",
        summary: "Git smart HTTP 的 refs 广播入口。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field(
            "service",
            "string",
            "`git-upload-pack` 或 `git-receive-pack`。",
            { required: true },
          ),
        ],
        responses: [
          block("git advertisement", "返回 Git 协议定义的 refs 广播流。"),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required / hidden check",
            "需要比赛管理员权限；`git-receive-pack` 只允许对隐藏比赛写入。",
          ),
          err(
            "400",
            "service 或 Git-Protocol 无效",
            "`service` 非法，或 `Git-Protocol` 请求头无效。",
          ),
          err(
            "404 / 412",
            "比赛或 bucket 不存在",
            "比赛不存在，或 bucket 不可用。",
          ),
        ],
      },
      {
        method: "OPTIONS",
        uri: "${API_BASE}/game/{game}/repo/{repo}/info/refs",
        summary: "与 `GET info/refs` 共用同一个处理逻辑。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field(
            "service",
            "string",
            "`git-upload-pack` 或 `git-receive-pack`。",
            { required: true },
          ),
        ],
        responses: [
          block("git advertisement", "返回与 GET 相同的 refs 广播流。"),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required / hidden check",
            "需要比赛管理员权限；`git-receive-pack` 只允许对隐藏比赛写入。",
          ),
          err(
            "400",
            "service 或 Git-Protocol 无效",
            "`service` 非法，或 `Git-Protocol` 请求头无效。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/repo/{repo}/git-upload-pack",
        summary: "执行 Git fetch 所需的 stateless RPC。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/x-git-upload-pack-request",
            "原始 Git RPC 请求体。",
          ),
        ],
        responses: [
          block(
            "application/x-git-upload-pack-result",
            "返回 Git fetch RPC 结果流。",
          ),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err(
            "400",
            "content type 无效",
            "请求体 content type 或 Git-Protocol 头不符合 Git 协议要求。",
          ),
          err(
            "404 / 412",
            "比赛或 bucket 不存在",
            "比赛不存在，或 bucket 不可用。",
          ),
        ],
      },
      {
        method: "OPTIONS",
        uri: "${API_BASE}/game/{game}/repo/{repo}/git-upload-pack",
        summary: "与 `POST git-upload-pack` 共用同一个处理逻辑。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/x-git-upload-pack-request",
            "原始 Git RPC 请求体。",
          ),
        ],
        responses: [
          block(
            "application/x-git-upload-pack-result",
            "返回 Git fetch RPC 结果流。",
          ),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err(
            "400",
            "content type 无效",
            "请求体 content type 或 Git-Protocol 头不符合 Git 协议要求。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/repo/{repo}/git-receive-pack",
        summary:
          "执行 Git push 所需的 stateless RPC，并触发 post-receive 同步。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/x-git-receive-pack-request",
            "原始 Git RPC 请求体。",
          ),
        ],
        responses: [
          block(
            "application/x-git-receive-pack-result",
            "返回 Git push RPC 结果流。",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required / hidden check",
            "需要比赛管理员权限，且只有隐藏比赛允许写入。",
          ),
          err(
            "400",
            "content type 无效",
            "请求体 content type 或 Git-Protocol 头不符合 Git 协议要求。",
          ),
          err("409", "仓库写锁冲突", "当前仓库正在被其他写入流程占用。"),
          err(
            "404 / 412",
            "比赛、bucket 或 server config 不可用",
            "比赛不存在，bucket 不可用，或内部 post-receive 依赖缺失。",
          ),
        ],
      },
      {
        method: "OPTIONS",
        uri: "${API_BASE}/game/{game}/repo/{repo}/git-receive-pack",
        summary: "与 `POST git-receive-pack` 共用同一个处理逻辑。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "application/x-git-receive-pack-request",
            "原始 Git RPC 请求体。",
          ),
        ],
        responses: [
          block(
            "application/x-git-receive-pack-result",
            "返回 Git push RPC 结果流。",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "game_admin_required / hidden check",
            "需要比赛管理员权限，且只有隐藏比赛允许写入。",
          ),
          err(
            "400",
            "content type 无效",
            "请求体 content type 或 Git-Protocol 头不符合 Git 协议要求。",
          ),
        ],
      },
    ],
  },
  {
    title: "比赛镜像仓库",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/registry/config",
        summary: "读取比赛级镜像仓库配置。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json(
            "200 OK",
            "返回 Registry 配置对象或 `null`。",
            [field("...", "registry config | null", "比赛级镜像仓库配置。")],
            "null",
          ),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/registry/refresh",
        summary: "清理比赛级镜像仓库缓存。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("空响应；仓库缓存已清理。")],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/registry/",
        summary: "列出比赛名下的镜像仓库 repo。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json(
            "200 OK",
            "返回 repo 名称数组。",
            [field("0", "string", "镜像 repo 名称。")],
            '["web","checker"]',
          ),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("404", "Registry 不可用", "当前环境没有可用的 Registry 后端。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/registry/",
        summary: "上传镜像文件到比赛级镜像仓库。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          block(
            "multipart/form-data",
            "只会消费 multipart 中的第一个文件字段；路由层限制 2 GiB。",
          ),
        ],
        responses: [emptyOk("空响应；镜像文件已开始导入仓库。")],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("404", "Registry 不可用", "当前环境没有可用的 Registry 后端。"),
          err("400", "上传体无效", "multipart 无法解析，或没有文件字段。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/registry/{image}",
        summary: "列出某个镜像 repo 的 tag 列表。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json(
            "200 OK",
            "返回 tag 数组。",
            [field("0", "string", "tag 名称。")],
            '["latest","2026-qual"]',
          ),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("404", "Registry 不可用", "当前环境没有可用的 Registry 后端。"),
          err("400", "镜像名缺失", "路径里的 image 参数为空或非法。"),
        ],
      },
    ],
  },
  {
    title: "参赛者视角与导出",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/solve",
        summary: "读取当前用户在该比赛中的解题记录。",
        auth: [gameAccess],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "返回 solve / submission 数组。", [
            field("challenge_id", "i64", "题目 ID。", { required: false }),
            field("solved_at", "timestamp", "解题时间。", { required: false }),
          ]),
        ],
        errors: [
          err(
            "403",
            "比赛上下文不可访问",
            "未参赛、队伍状态不合法，或比赛对当前用户不可见。",
          ),
          err("404 / 412", "比赛不存在", "路径参数无效，或比赛不存在。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/instance",
        summary: "读取当前用户关联的运行中实例列表。",
        auth: [gameAccess],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "返回实例数组。", [
            field("name", "string", "实例名称。"),
            field("ports", "u16[]", "开放端口。"),
            field("challenge_id", "i64", "题目 ID。"),
          ]),
        ],
        errors: [
          err(
            "403",
            "比赛上下文不可访问",
            "未参赛、队伍状态不合法，或比赛对当前用户不可见。",
          ),
          err(
            "404 / 412",
            "比赛或集群不可用",
            "比赛不存在，或实例所需的 cluster / env 配置不可用。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/statistics/",
        summary: "获取比赛级统计对象。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("training", "bool?", "是否按训练视角导出。", {
            required: false,
          }),
          field("institute", "i64?", "机构过滤。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回 `GameStatistics` 对象。", [
            field("...", "GameStatistics", "比赛级统计聚合结果。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("400", "查询参数无效", "导出参数无法解析时返回。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/statistics/export",
        summary: "导出统计对象、榜单与审核数据。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("training", "bool?", "是否按训练视角导出。", {
            required: false,
          }),
          field("institute", "i64?", "机构过滤。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回统计导出对象。", [
            field("statistics", "object", "比赛统计。"),
            field("scoreboard", "object", "榜单与成员。"),
            field("audits", "audit[]", "审核记录。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("400", "查询参数无效", "导出参数无法解析时返回。"),
        ],
      },
    ],
  },
];

export const zhGameChallengeGroups: ApiEndpointGroupSpec[] = [
  {
    title: "题目集合与发布",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/",
        summary: "分页获取题目列表；非管理员只能看到满足可见性条件的题目。",
        auth: [basicVerified, gameAccess],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("page", "u64?", "页码。", { required: false }),
          field("page_size", "u64?", "每页条数。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回分页题目结果。", [
            field("0", "challenge[]", "题目数组。"),
            field("1", "u64", "总条数。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified + game_access_required",
            "需要已登录、已验证且可访问该比赛。",
          ),
          err(
            "403",
            "比赛未开始",
            "非管理员在比赛开始前不能看到普通比赛题目。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/",
        summary: "创建隐藏题目并分配题目 bucket。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "完整 challenge 模型。", [
            field("...", "challenge::Model", "完整题目配置对象。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的题目模型。", [
            field("id", "i64", "题目 ID。"),
            field("name", "string", "题目名称。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err(
            "404 / 412",
            "比赛或 bucket 不存在",
            "比赛不存在，或比赛 bucket 不可用。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}",
        summary: "读取单个题目；非管理员看到的是脱敏内容。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "返回题目模型。", [
            field("id", "i64", "题目 ID。"),
            field("name", "string", "题目名称。"),
            field("hidden", "bool", "是否隐藏。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
          err(
            "404 / 412",
            "比赛或题目不存在",
            "路径参数无效，或比赛 / 题目不存在。",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}",
        summary: "更新题目配置；要求题目当前处于隐藏状态。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "完整 challenge 模型。", [
            field("...", "challenge::Model", "完整题目配置对象。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的题目模型。", [
            field("id", "i64", "题目 ID。"),
            field("name", "string", "题目名称。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("412", "题目必须先隐藏", "未隐藏的题目不能直接修改核心配置。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}",
        summary: "删除题目与底层 bucket。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [emptyOk("空响应；题目已删除。")],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err(
            "404 / 412",
            "题目或 bucket 不存在",
            "题目不存在，或题目 bucket 不可用。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/publish",
        summary: "发布题目；发布前会进行 checker lint 等校验。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "返回已发布的题目模型。", [
            field("id", "i64", "题目 ID。"),
            field("hidden", "bool", "发布后通常为 `false`。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err(
            "412",
            "发布前检查失败",
            "checker lint 未通过，或 bucket 处于非法状态。",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/publish",
        summary: "下架题目。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "返回下架后的题目模型。", [
            field("id", "i64", "题目 ID。"),
            field("hidden", "bool", "下架后通常为 `true`。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/history",
        summary: "获取题目目录的 Git / bucket 历史。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "返回历史记录数组。", [
            field("...", "history[]", "题目目录的历史记录。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err(
            "404 / 412",
            "题目或 bucket 不存在",
            "题目不存在，或题目 bucket 不可用。",
          ),
        ],
      },
    ],
  },
  {
    title: "答案、附件与环境",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/answer",
        summary: "读取题目答案；对普通用户仍受归档策略限制。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          block("200 OK", "返回 JSON 字符串形式的答案。", '"flag{example}"'),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
          err("403", "答案暂不可见", "比赛尚未归档，且当前调用者不是管理员。"),
          err(
            "404 / 412",
            "题目或 bucket 不存在",
            "题目不存在，或题目 bucket 不可用。",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/answer",
        summary: "覆盖保存题目答案。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          block(
            "application/json string",
            "直接接收字符串正文。",
            '"flag{new}"',
          ),
        ],
        responses: [
          block("200 OK", "返回保存后的 JSON 字符串答案。", '"flag{new}"'),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err(
            "404 / 412",
            "题目或 bucket 不存在",
            "题目不存在，或题目 bucket 不可用。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/file",
        summary: "读取题目附件列表，或直接下载某个附件。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field(
            "folder",
            "string?",
            "管理员模式下可指定 `static` / `mapped` / `checker`。",
            { required: false },
          ),
          field("file", "string?", "指定文件名时返回文件流。", {
            required: false,
          }),
          field("all", "bool?", "管理员模式下是否列出全部目录。", {
            required: false,
          }),
        ],
        responses: [
          json(
            "200 OK",
            "不带 `file` 时返回文件列表。",
            [field("0", "string", "文件名。")],
            '["dist.zip","attachments.txt"]',
          ),
          block("200 stream", "带 `file` 时直接返回附件流。"),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
          err(
            "403",
            "目录越权",
            "普通用户请求 `all=true` 或 `checker` 目录会被拒绝。",
          ),
          err("404", "附件不存在", "指定文件不存在或当前调用者无权访问。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/file/",
        summary: "上传题目附件。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field(
            "folder",
            "string",
            "目标目录，通常是 `static` / `mapped` / `checker`。",
            { required: true },
          ),
        ],
        body: [
          block(
            "multipart/form-data",
            "会消费 multipart 中的文件字段；路由层限制 1 GiB。",
          ),
        ],
        responses: [emptyOk("空响应；附件已写入 bucket。")],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("412", "题目必须先隐藏", "公开题目不允许直接修改附件。"),
          err("400", "上传体无效", "multipart 解析失败，或文件名缺失。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/file/",
        summary: "删除指定题目附件。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field("folder", "string", "目标目录。", { required: true }),
          field("file", "string", "待删除文件名。", { required: true }),
        ],
        responses: [emptyOk("空响应；附件已删除。")],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("412", "题目必须先隐藏", "公开题目不允许直接修改附件。"),
          err("400", "参数缺失", "没有提供 `folder` 或 `file`。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/env",
        summary: "读取题目在线环境配置；普通用户看到的是脱敏版本。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json(
            "200 OK",
            "返回环境配置对象或 `null`。",
            [field("...", "ChallengeEnv | null", "题目在线环境配置。")],
            "null",
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
          err(
            "404 / 412",
            "题目或 bucket 不存在",
            "题目不存在，或题目 bucket 不可用。",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/env",
        summary: "保存题目在线环境配置。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "ChallengeEnv 配置对象。", [
            field("...", "ChallengeEnv", "在线环境配置对象。"),
          ]),
        ],
        responses: [emptyOk("空响应；环境配置已保存。")],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("412", "题目必须先隐藏", "公开题目不允许直接修改环境配置。"),
          err("400", "端口配置冲突", "存在重复 exposed port 等显式校验失败。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/env",
        summary: "删除题目在线环境配置。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [emptyOk("空响应；环境配置已删除。")],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("412", "题目必须先隐藏", "公开题目不允许直接修改环境配置。"),
        ],
      },
    ],
  },
  {
    title: "Checker、提示、提交与实例",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/instance",
        summary: "管理员读取该题所有运行中的实例。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "返回实例数组。", [
            field("name", "string", "实例名称。"),
            field("ports", "u16[]", "开放端口。"),
            field("user_id", "i64", "所属用户。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/instance",
        summary: "启动当前用户的题目实例。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [emptyOk("空响应；实例启动任务已提交。")],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
          err(
            "412",
            "环境前置条件不满足",
            "集群未启用、未配置 env、没有 exposed port，或触发实例数 / 冷静期限制。",
          ),
          err("409", "实例已存在", "当前用户 / 队伍已存在运行中的题目实例。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/instance",
        summary: "续期或延长当前用户的题目实例。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [emptyOk("空响应；实例续期请求已接受。")],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
          err("404", "实例不存在", "当前用户没有可续期的实例。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/instance",
        summary: "停止当前用户的题目实例。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [emptyOk("空响应；实例停止请求已接受。")],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
          err("404", "实例不存在", "当前用户没有可停止的实例。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/checker",
        summary: "读取 checker 脚本，并可选返回 lint 结果。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field("lint", "bool?", "是否同时返回 lint 结果。", {
            required: false,
          }),
        ],
        responses: [
          json("200 OK", "返回 checker 内容与 lint 结果。", [
            field("script", "string", "checker 脚本。"),
            field("lint", "DiagnosticMarker[]", "lint 结果。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err(
            "404 / 412",
            "题目或 bucket 不存在",
            "题目不存在，或题目 bucket 不可用。",
          ),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/checker",
        summary: "覆盖保存 checker 脚本。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "checker 保存载荷。", [
            field("content", "string", "新的 checker 脚本文本。"),
          ]),
        ],
        responses: [emptyOk("空响应；checker 脚本已更新，相关缓存会失效。")],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("412", "题目必须先隐藏", "公开题目不允许直接修改 checker。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/hint",
        summary: "读取题目提示列表。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "返回提示数组。", [
            field("id", "i64", "提示 ID。"),
            field("content", "string", "提示内容或脱敏内容。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/hint",
        summary: "创建提示。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "hint 模型。", [
            field("content", "string", "提示文本。"),
            field("price", "i64?", "价格。", { required: false }),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的 hint 模型。", [
            field("id", "i64", "提示 ID。"),
            field("content", "string", "提示内容。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/hint",
        summary: "删除提示。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [field("id", "i64", "提示 ID。", { required: true })],
        responses: [emptyOk("空响应；提示已删除。")],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("400", "参数缺失", "没有提供合法的 `id`。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/hint/unlock",
        summary: "消耗队伍积分解锁收费提示。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "提示解锁载荷。", [
            field("id", "i64", "待解锁提示 ID。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回新增的 extra / 扣分记录。", [
            field("id", "i64", "记录 ID。"),
            field("score", "i64", "积分变化。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
          err("403", "比赛状态不允许", "比赛不在进行中或题目尚未发布。"),
          err(
            "409 / 412",
            "无需或无法解锁",
            "题目已归档可直接看提示、提示已解锁、提示不属于当前题目，或积分不足。",
          ),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/submission",
        summary: "管理员分页获取该题目的所有提交记录。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field("page", "u64?", "页码。", { required: false }),
          field("page_size", "u64?", "每页条数。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回分页提交结果。", [
            field("0", "submission[]", "提交数组。"),
            field("1", "u64", "总条数。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("400", "查询参数无效", "分页参数无法解析时返回。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/submit",
        summary:
          "读取提交状态；带 `id` 时返回单条提交，否则返回当前题的 solve 概览。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        query: [
          field("id", "i64?", "指定后读取单条提交记录。", { required: false }),
        ],
        responses: [
          json(
            "200 OK",
            "返回单条 submission，或 `{ solved, solves }` 概览对象。",
            [
              field("solved", "bool", "当前调用者是否已经通过。", {
                required: false,
              }),
              field("solves", "i64", "已通过次数。", { required: false }),
            ],
          ),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
          err(
            "404",
            "提交不存在",
            "指定 `id` 后，提交不存在或不属于当前调用者。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/submit",
        summary: "提交 flag，并把 checker 工作放入后端队列。",
        auth: [basicVerified, challengeAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json(
            "application/json",
            "提交载荷。",
            [field("content", "string", "待校验的 flag / answer 文本。")],
            '{"content":"flag{example}"}',
          ),
        ],
        responses: [
          json("200 OK", "返回创建后的 submission 模型。", [
            field("id", "i64", "提交 ID。"),
            field("state", "string", "当前提交状态。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "challenge_access_required",
            "需要已登录、已验证且满足题目访问条件。",
          ),
          err(
            "403",
            "前置条件未满足",
            "队伍尚未解出题目要求的前置挑战，先完成前置挑战后再提交。",
          ),
          err("429", "提交过快", "当前时间窗口内提交次数过多。"),
        ],
      },
    ],
  },
  {
    title: "前置条件",
    items: [
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/challenge/{challenge}/prerequisites",
        summary:
          "只更新题目的前置挑战与解锁数量；发布状态的题目也允许调用，不影响计分配置。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json(
            "application/json",
            "前置条件载荷。",
            [
              field(
                "prerequisites",
                "i64[]",
                "前置挑战 ID 数组，会做存在性检查与环检测，不能引用自身。",
              ),
              field(
                "unlock_limit",
                "i32",
                "需要解出的前置数量，`0` 表示全部。",
              ),
            ],
            '{"prerequisites":[1,2,3],"unlock_limit":2}',
          ),
        ],
        responses: [
          json("200 OK", "返回更新后的题目模型。", [
            field("prerequisites", "i64[]", "前置挑战 ID 数组。"),
            field("unlock_limit", "i32", "解锁数量。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err(
            "400",
            "前置条件无效",
            "前置挑战不存在、引用自身或构成环，或解锁数量越界。",
          ),
        ],
      },
    ],
  },
];

export const zhGameMilestoneGroups: ApiEndpointGroupSpec[] = [
  {
    title: "里程碑",
    description:
      "比赛维度的固定加分目标：队伍解出足够多的前置挑战后获得 `bonus_score` 固定加分，计入队伍总分。`unlock_limit` 为 `0` 表示需要解出全部前置挑战。",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/milestone/",
        summary: "列出比赛的全部里程碑。",
        auth: [basicVerified, gameAccess],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "返回里程碑模型数组。", [
            field("id", "i64", "里程碑 ID。"),
            field("name", "string", "里程碑名称。"),
            field("description", "string", "里程碑描述。"),
            field("prerequisites", "i64[]", "前置挑战 ID 数组。"),
            field("unlock_limit", "i32", "需要解出的前置数量，`0` 表示全部。"),
            field("bonus_score", "i32", "达成后获得的固定加分。"),
            field("avatar", "string?", "里程碑图标。", { required: false }),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified + game_access_required",
            "需要已登录、已验证且可访问该比赛。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/milestone/",
        summary: "创建里程碑，并同步到比赛 bucket。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "完整里程碑模型。", [
            field("...", "challenge_milestone::Model", "完整里程碑配置对象。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的里程碑模型。", [
            field("id", "i64", "里程碑 ID。"),
            field("name", "string", "里程碑名称。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("400", "校验失败", "名称或描述为空、加分越界或字段超长。"),
          err("409", "名称冲突", "同比赛中已存在同名里程碑。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/milestone/{challenge_milestone}",
        summary: "更新里程碑属性；更新后会重算全比赛的队伍分数以反映新的加分。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "完整里程碑模型。", [
            field("...", "challenge_milestone::Model", "完整里程碑配置对象。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的里程碑模型。", [
            field("id", "i64", "里程碑 ID。"),
            field("name", "string", "里程碑名称。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员；跨比赛访问里程碑返回 403。",
          ),
          err("400", "校验失败", "名称或描述为空、加分越界或字段超长。"),
          err("409", "名称冲突", "同比赛中已存在同名里程碑。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/milestone/{challenge_milestone}",
        summary: "删除单个里程碑，并重算全比赛的队伍分数。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("里程碑已删除。")],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员；跨比赛访问里程碑返回 403。",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/milestone/all",
        summary: "删除比赛的全部里程碑，并重算全比赛的队伍分数。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("全部里程碑已删除。")],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
        ],
      },
    ],
  },
];

export const zhGameChatGroups: ApiEndpointGroupSpec[] = [
  {
    title: "聊天会话",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/chat/unread",
        summary: "读取当前队伍未读的管理员消息。",
        auth: [basicVerified, gameAccess],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "返回未读聊天数组。", [
            field("id", "i64", "消息 ID。"),
            field("content", "string", "消息内容。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified + game_access_required",
            "需要已登录、已验证且可访问该比赛。",
          ),
          err("412", "Hammer 未启用", "比赛没有开启聊天 / 锤子策略。"),
          err("404", "队伍不存在", "当前用户在比赛中没有队伍。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/chat/admin/",
        summary: "管理员分页查看聊天会话列表。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("page", "u64?", "页码。", { required: false }),
          field("page_size", "u64?", "每页条数。", { required: false }),
          field("challenge_id", "i64?", "题目过滤。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回聊天会话数组。", [
            field("...", "chat session[]", "会话对象数组。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("412", "Hammer 未启用", "比赛没有开启聊天 / 锤子策略。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/chat/admin/session",
        summary: "管理员读取指定队伍 + 题目的聊天记录。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("team_id", "i64", "队伍 ID。", { required: true }),
          field("challenge_id", "i64", "题目 ID。", { required: true }),
        ],
        responses: [
          json("200 OK", "返回聊天消息数组。", [
            field("id", "i64", "消息 ID。"),
            field("content", "string", "消息内容。"),
            field("is_admin", "bool", "是否由管理员发出。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("412", "Hammer 未启用", "比赛没有开启聊天 / 锤子策略。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/chat/admin/session",
        summary: "管理员向指定会话发送回复。",
        auth: [basicVerified, gameAccess, gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("team_id", "i64", "队伍 ID。", { required: true }),
          field("challenge_id", "i64", "题目 ID。", { required: true }),
        ],
        body: [
          json("application/json", "聊天消息载荷。", [
            field("content", "string", "消息正文。"),
          ]),
        ],
        responses: [emptyOk("空响应；管理员消息已写入会话。")],
        errors: [
          err(
            "401 / 403",
            "管理员权限不足",
            "需要已登录、已验证且是比赛管理员。",
          ),
          err("412", "Hammer 未启用", "比赛没有开启聊天 / 锤子策略。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/chat/{challenge}/",
        summary: "参赛者读取自己队伍在该题目的聊天记录。",
        auth: [basicVerified, gameAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        responses: [
          json("200 OK", "返回聊天消息数组。", [
            field("id", "i64", "消息 ID。"),
            field("content", "string", "消息内容。"),
            field("is_admin", "bool", "是否由管理员发出。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified + game_access_required",
            "需要已登录、已验证且可访问该比赛。",
          ),
          err("412", "Hammer 未启用", "比赛没有开启聊天 / 锤子策略。"),
          err("404", "队伍不存在", "当前用户在比赛中没有队伍。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/chat/{challenge}/",
        summary: "参赛者向管理员发送消息；连续多次发言会被限流。",
        auth: [basicVerified, gameAccess],
        data: [prepareGame, prepareTeamInfo, prepareChallenge],
        body: [
          json("application/json", "聊天消息载荷。", [
            field("content", "string", "消息正文。"),
          ]),
        ],
        responses: [emptyOk("空响应；消息已写入会话并发布事件。")],
        errors: [
          err(
            "401 / 403",
            "Basic + Verified + game_access_required",
            "需要已登录、已验证且可访问该比赛。",
          ),
          err("412", "Hammer 未启用", "比赛没有开启聊天 / 锤子策略。"),
          err("404", "队伍不存在", "当前用户在比赛中没有队伍。"),
          err(
            "429",
            "等待管理员回复",
            "玩家在管理员回复前最多连续发送 3 条消息。",
          ),
        ],
      },
    ],
  },
];

export const zhGameTeamGroups: ApiEndpointGroupSpec[] = [
  {
    title: "当前队伍",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/self",
        summary: "读取当前用户所在队伍的扩展模型。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "返回当前队伍扩展模型。", [
            field("id", "i64", "队伍 ID。"),
            field("name", "string", "队伍名称。"),
            field("members", "user[]", "成员列表。", { required: false }),
          ]),
        ],
        errors: [err("404", "没有队伍", "当前用户在该比赛里没有队伍。")],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/team/self",
        summary: "更新当前队伍的名称、标签或机构。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "队伍更新载荷。", [
            field("name", "string", "队伍名称。"),
            field("tag", "string?", "队伍标签。", { required: false }),
            field("institute_id", "i64?", "机构 ID。", { required: false }),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的队伍模型。", [
            field("id", "i64", "队伍 ID。"),
            field("name", "string", "队伍名称。"),
          ]),
        ],
        errors: [
          err("404", "没有队伍", "当前用户在该比赛里没有队伍。"),
          err(
            "412",
            "比赛状态或机构校验失败",
            "比赛已归档，或成员机构与目标机构不匹配。",
          ),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/team/self",
        summary: "退出当前队伍；队伍为空时会被自动删除。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        responses: [emptyOk("空响应；退队成功。")],
        errors: [
          err("404", "没有队伍", "当前用户在该比赛里没有队伍。"),
          err("412", "比赛状态不允许", "比赛进行中或已归档时不能退队。"),
        ],
      },
    ],
  },
  {
    title: "创建、加入与查询",
    items: [
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/team/",
        summary: "创建新队伍。",
        auth: [basicVerified],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "建队载荷。", [
            field("name", "string", "队伍名称。"),
            field("tag", "string?", "队伍标签。", { required: false }),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的队伍模型。", [
            field("id", "i64", "队伍 ID。"),
            field("token", "string", "队伍加入 token。"),
          ]),
        ],
        errors: [
          err("401 / 403", "Basic + Verified", "需要已登录且完成邮箱验证。"),
          err(
            "412",
            "比赛状态不允许",
            "比赛还没到参赛时间、已经结束，或当前用户机构不满足要求。",
          ),
          err("409", "已有队伍", "当前用户已经在某个队伍中。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/team/",
        summary: "通过 token 加入现有队伍。",
        auth: [basicVerified],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "加队载荷。", [
            field("token", "string", "队伍加入 token。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回加入后的队伍模型。", [
            field("id", "i64", "队伍 ID。"),
            field("name", "string", "队伍名称。"),
          ]),
        ],
        errors: [
          err("401 / 403", "Basic + Verified", "需要已登录且完成邮箱验证。"),
          err(
            "412",
            "比赛状态或队伍校验失败",
            "比赛状态不允许、队伍满员或机构不匹配。",
          ),
          err("409", "已有队伍", "当前用户已经在某个队伍中。"),
          err("404", "队伍不存在", "token 对应队伍不存在。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/",
        summary: "分页获取比赛队伍列表。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("page", "u64?", "页码。", { required: false }),
          field("page_size", "u64?", "每页条数。", { required: false }),
          field("order", "string?", "排序字段。", { required: false }),
          field("filter", "string?", "关键字过滤。", { required: false }),
          field("institute_id", "i64?", "机构过滤。", { required: false }),
          field("asc", "bool?", "是否升序。", { required: false }),
          field("min_state", "i32?", "最小状态过滤。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回分页结果。", [
            field("0", "team[]", "队伍数组。"),
            field("1", "u64", "总条数。"),
          ]),
        ],
        errors: [err("400", "查询参数无效", "分页或过滤参数无法解析时返回。")],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/query",
        summary: "通过加入 token 查询队伍。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo],
        query: [
          field("token", "string", "队伍加入 token。", { required: true }),
        ],
        responses: [
          json("200 OK", "返回队伍模型。", [
            field("id", "i64", "队伍 ID。"),
            field("name", "string", "队伍名称。"),
          ]),
        ],
        errors: [err("404", "队伍不存在", "token 对应队伍不存在。")],
      },
    ],
  },
  {
    title: "队伍详情与额外加分项",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/{team}",
        summary: "读取单个队伍；非管理员看到的是脱敏结果。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        query: [
          field("ex", "bool?", "是否请求扩展模型。", { required: false }),
        ],
        responses: [
          json("200 OK", "返回队伍模型或扩展模型。", [
            field("id", "i64", "队伍 ID。"),
            field("name", "string", "队伍名称。"),
          ]),
        ],
        errors: [
          err("404 / 412", "队伍不存在", "路径参数无效，或队伍不存在。"),
        ],
      },
      {
        method: "PATCH",
        uri: "${API_BASE}/game/{game}/team/{team}",
        summary: "管理员更新队伍模型。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        body: [
          json("application/json", "完整 team 模型。", [
            field("...", "team::Model", "完整队伍对象。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回更新后的队伍模型。", [
            field("id", "i64", "队伍 ID。"),
            field("name", "string", "队伍名称。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("404 / 412", "队伍不存在", "路径参数无效，或队伍不存在。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/team/{team}",
        summary: "管理员删除队伍。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        responses: [emptyOk("空响应；队伍已删除。")],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/{team}/rank",
        summary: "计算该队伍当前排名。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        responses: [
          json(
            "200 OK",
            "返回排名值。",
            [field("rank", "u64", "当前排名。")],
            "1",
          ),
        ],
        errors: [
          err("412", "队伍状态无效", "隐藏前的非法状态队伍不能参与排名计算。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/{team}/member",
        summary: "读取队伍成员列表。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        responses: [
          json("200 OK", "返回成员数组。", [
            field("id", "i64", "用户 ID。"),
            field("nickname", "string", "昵称。"),
          ]),
        ],
        errors: [
          err("404 / 412", "队伍不存在", "路径参数无效，或队伍不存在。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/{team}/solve",
        summary: "读取队伍解题记录。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        responses: [
          json("200 OK", "返回 solve / submission 数组。", [
            field("challenge_id", "i64", "题目 ID。", { required: false }),
            field("solved_at", "timestamp", "通过时间。", { required: false }),
          ]),
        ],
        errors: [
          err("404 / 412", "队伍不存在", "路径参数无效，或队伍不存在。"),
        ],
      },
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/team/{team}/extra",
        summary: "读取队伍额外加分 / 扣分项列表。",
        auth: [guestAware],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        responses: [
          json("200 OK", "返回 extra 数组。", [
            field("id", "i64", "记录 ID。"),
            field("score", "i64", "分值变化。"),
          ]),
        ],
        errors: [
          err("404 / 412", "队伍不存在", "路径参数无效，或队伍不存在。"),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/team/{team}/extra",
        summary: "管理员新增队伍额外加分 / 扣分项。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        body: [
          json("application/json", "extra 模型。", [
            field("score", "i64", "分值变化。"),
            field("reason", "string?", "原因。", { required: false }),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的 extra 模型。", [
            field("id", "i64", "记录 ID。"),
            field("score", "i64", "分值变化。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/team/{team}/extra",
        summary: "管理员删除队伍额外加分 / 扣分项。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareTeam],
        query: [field("id", "i64", "extra 记录 ID。", { required: true })],
        responses: [emptyOk("空响应；extra 记录已删除。")],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("404", "记录不存在", "找不到目标 extra，或它不属于当前队伍。"),
        ],
      },
    ],
  },
];

export const zhGameNotificationGroups: ApiEndpointGroupSpec[] = [
  {
    title: "比赛通知",
    items: [
      {
        method: "GET",
        uri: "${API_BASE}/game/{game}/notification/",
        summary: "读取比赛通知列表。",
        auth: [gameAccess],
        data: [prepareGame, prepareTeamInfo],
        responses: [
          json("200 OK", "返回通知数组。", [
            field("id", "i64", "通知 ID。"),
            field("title", "string", "标题。"),
            field("content", "string", "正文。"),
          ]),
        ],
        errors: [
          err(
            "401 / 403",
            "game_access_required",
            "需要已登录且可访问该比赛。",
          ),
        ],
      },
      {
        method: "POST",
        uri: "${API_BASE}/game/{game}/notification/",
        summary: "创建比赛通知。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo],
        body: [
          json("application/json", "notification 模型。", [
            field("title", "string", "标题。"),
            field("content", "string", "正文。"),
          ]),
        ],
        responses: [
          json("200 OK", "返回创建后的通知模型。", [
            field("id", "i64", "通知 ID。"),
            field("title", "string", "标题。"),
          ]),
        ],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
        ],
      },
      {
        method: "DELETE",
        uri: "${API_BASE}/game/{game}/notification/{notification}/",
        summary: "删除比赛通知。",
        auth: [gameAdmin],
        data: [prepareGame, prepareTeamInfo, prepareNotification],
        responses: [emptyOk("空响应；通知已删除。")],
        errors: [
          err("401 / 403", "game_admin_required", "需要比赛管理员权限。"),
          err("404 / 412", "通知不存在", "路径参数无效，或通知不存在。"),
        ],
      },
    ],
  },
];

export const zhInternalGroups: ApiEndpointGroupSpec[] = [
  {
    title: "内部 Git Hook",
    items: [
      {
        method: "POST",
        uri: "${API_BASE}/internal/git-hook/post-receive",
        summary: "处理临时 post-receive hook，流式输出仓库同步日志。",
        auth: [internalHookAuth],
        query: [
          field("session", "string", "一次性 session 标识。", {
            required: true,
          }),
          field("auth", "string", "一次性鉴权字符串。", { required: true }),
        ],
        body: [
          block(
            "text/plain",
            "原始 Git post-receive payload，通常是多行 `<old> <new> <ref>` 文本。",
          ),
        ],
        responses: [block("text/plain stream", "流式返回同步过程日志。")],
        errors: [
          err(
            "403",
            "来源或鉴权失败",
            "请求不是来自本机，或 `session` / `auth` 不匹配。",
          ),
          err("410", "hook 已过期", "一次性 session 已失效。"),
          err(
            "400",
            "payload 无效",
            "请求体不是合法的 UTF-8 文本，或行格式不符合 Git post-receive 约定。",
          ),
        ],
      },
    ],
  },
];

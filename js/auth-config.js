/* SIEGLO 技术支持中心 · 授权配置（公开文件：仅含口令校验数据，不含明文密钥） */
window.SIEGLO_AUTH_CFG = {
  "v": 1,
  "kdf": "PBKDF2-SHA256",
  "iter": 250000,
  "salt": "yawoHwdWX9Ml0wm+auM9bA==",
  "roleLabels": {
    "internal": "内部账号",
    "agent": "代理商账号"
  },
  "accounts": [
    {
      "id": "acc9bd89656",
      "name": "主管",
      "role": "internal",
      "hint": "SC5Z",
      "iv": "yLyZ6vk4YDkrUSlq",
      "w": "Yxa+wIud8+Nbwjj2zvmFisnAp37t8WUOOT+tnGSq/RDcQurUqark/VVbMbW06/Di"
    },
    {
      "id": "accb3afea21",
      "name": "代理商示例",
      "role": "agent",
      "hint": "N4W1",
      "iv": "EA6RgfEDydIYTgde",
      "w": "n5dyYcqKrHZTB25tBGrr0ghxLHMokMTVn/iEZfCsUZX53d1JEQk16ADxq2slhFXM"
    }
  ]
};

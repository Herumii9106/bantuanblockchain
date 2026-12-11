// IDL program bantuan_trace (hasil `anchor idl build`). Jangan diubah manual.
export const IDL = {
  "address": "HAzzcKkVaGsT2eccvDd4MhBpAPKcTVVjs1b3sg1E9SWk",
  "metadata": {
    "name": "bantuan_trace",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Created with Anchor"
  },
  "instructions": [
    {
      "name": "ajukan",
      "discriminator": [
        145,
        205,
        69,
        248,
        145,
        54,
        188,
        20
      ],
      "accounts": [
        {
          "name": "bantuan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  98,
                  97,
                  110,
                  116,
                  117,
                  97,
                  110
                ]
              },
              {
                "kind": "arg",
                "path": "kode"
              }
            ]
          }
        },
        {
          "name": "penyalur_akun",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  101,
                  110,
                  121,
                  97,
                  108,
                  117,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "penyalur"
              }
            ]
          }
        },
        {
          "name": "penyalur",
          "writable": true,
          "signer": true
        },
        {
          "name": "system_program",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "kode",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        },
        {
          "name": "data_hash",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        },
        {
          "name": "penerima",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "batalkan",
      "discriminator": [
        48,
        22,
        199,
        31,
        92,
        38,
        231,
        239
      ],
      "accounts": [
        {
          "name": "bantuan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  98,
                  97,
                  110,
                  116,
                  117,
                  97,
                  110
                ]
              },
              {
                "kind": "arg",
                "path": "kode"
              }
            ]
          }
        },
        {
          "name": "penyalur_akun",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  101,
                  110,
                  121,
                  97,
                  108,
                  117,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "penyalur"
              }
            ]
          }
        },
        {
          "name": "penyalur",
          "signer": true
        }
      ],
      "args": [
        {
          "name": "kode",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    },
    {
      "name": "cairkan",
      "discriminator": [
        1,
        112,
        225,
        181,
        132,
        134,
        30,
        202
      ],
      "accounts": [
        {
          "name": "bantuan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  98,
                  97,
                  110,
                  116,
                  117,
                  97,
                  110
                ]
              },
              {
                "kind": "arg",
                "path": "kode"
              }
            ]
          }
        },
        {
          "name": "penyalur_akun",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  101,
                  110,
                  121,
                  97,
                  108,
                  117,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "penyalur"
              }
            ]
          }
        },
        {
          "name": "penyalur",
          "signer": true
        }
      ],
      "args": [
        {
          "name": "kode",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    },
    {
      "name": "hapus_penyalur",
      "discriminator": [
        163,
        237,
        28,
        61,
        148,
        127,
        179,
        147
      ],
      "accounts": [
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "penyalur_akun",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  101,
                  110,
                  121,
                  97,
                  108,
                  117,
                  114
                ]
              },
              {
                "kind": "arg",
                "path": "penyalur_key"
              }
            ]
          }
        },
        {
          "name": "admin",
          "writable": true,
          "signer": true,
          "relations": [
            "config"
          ]
        }
      ],
      "args": [
        {
          "name": "_penyalur_key",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "init_config",
      "discriminator": [
        23,
        235,
        115,
        232,
        168,
        96,
        1,
        231
      ],
      "accounts": [
        {
          "name": "config",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "admin",
          "writable": true,
          "signer": true
        },
        {
          "name": "system_program",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "konfirmasi_terima",
      "discriminator": [
        185,
        1,
        100,
        181,
        253,
        37,
        221,
        89
      ],
      "accounts": [
        {
          "name": "bantuan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  98,
                  97,
                  110,
                  116,
                  117,
                  97,
                  110
                ]
              },
              {
                "kind": "arg",
                "path": "kode"
              }
            ]
          }
        },
        {
          "name": "penerima",
          "signer": true
        }
      ],
      "args": [
        {
          "name": "kode",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    },
    {
      "name": "setujui",
      "discriminator": [
        214,
        186,
        185,
        162,
        180,
        23,
        162,
        9
      ],
      "accounts": [
        {
          "name": "bantuan",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  98,
                  97,
                  110,
                  116,
                  117,
                  97,
                  110
                ]
              },
              {
                "kind": "arg",
                "path": "kode"
              }
            ]
          }
        },
        {
          "name": "penyalur_akun",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  101,
                  110,
                  121,
                  97,
                  108,
                  117,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "penyalur"
              }
            ]
          }
        },
        {
          "name": "penyalur",
          "signer": true
        }
      ],
      "args": [
        {
          "name": "kode",
          "type": {
            "array": [
              "u8",
              32
            ]
          }
        }
      ]
    },
    {
      "name": "tambah_penyalur",
      "discriminator": [
        171,
        201,
        232,
        94,
        76,
        23,
        30,
        136
      ],
      "accounts": [
        {
          "name": "config",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              }
            ]
          }
        },
        {
          "name": "penyalur_akun",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  101,
                  110,
                  121,
                  97,
                  108,
                  117,
                  114
                ]
              },
              {
                "kind": "arg",
                "path": "penyalur_key"
              }
            ]
          }
        },
        {
          "name": "admin",
          "writable": true,
          "signer": true,
          "relations": [
            "config"
          ]
        },
        {
          "name": "system_program",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "_penyalur_key",
          "type": "pubkey"
        }
      ]
    }
  ],
  "accounts": [
    {
      "name": "Bantuan",
      "discriminator": [
        235,
        247,
        34,
        226,
        58,
        148,
        194,
        54
      ]
    },
    {
      "name": "Config",
      "discriminator": [
        155,
        12,
        170,
        224,
        30,
        250,
        204,
        130
      ]
    },
    {
      "name": "PenyalurTerdaftar",
      "discriminator": [
        227,
        227,
        216,
        148,
        41,
        230,
        70,
        36
      ]
    }
  ],
  "events": [
    {
      "name": "StatusBerubah",
      "discriminator": [
        57,
        5,
        62,
        71,
        154,
        62,
        164,
        113
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "StatusTidakSesuai",
      "msg": "Status penyaluran tidak sesuai"
    },
    {
      "code": 6001,
      "name": "BukanPenerima",
      "msg": "Wallet bukan penerima catatan ini"
    },
    {
      "code": 6002,
      "name": "BukanPenyalurCatatan",
      "msg": "Wallet bukan penyalur yang membuat catatan ini"
    }
  ],
  "types": [
    {
      "name": "Bantuan",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "penerima",
            "type": "pubkey"
          },
          {
            "name": "penyalur",
            "type": "pubkey"
          },
          {
            "name": "data_hash",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "status",
            "type": "u8"
          },
          {
            "name": "dibuat",
            "type": "i64"
          },
          {
            "name": "diperbarui",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "Config",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "admin",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "PenyalurTerdaftar",
      "type": {
        "kind": "struct",
        "fields": []
      }
    },
    {
      "name": "StatusBerubah",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "kode",
            "type": {
              "array": [
                "u8",
                32
              ]
            }
          },
          {
            "name": "status",
            "type": "u8"
          },
          {
            "name": "pelaku",
            "type": "pubkey"
          },
          {
            "name": "waktu",
            "type": "i64"
          }
        ]
      }
    }
  ]
};

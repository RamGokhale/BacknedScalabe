IF OBJECT_ID('dbo.Roles', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.Roles (
    Id TINYINT NOT NULL CONSTRAINT PK_Roles PRIMARY KEY,
    Name VARCHAR(20) NOT NULL CONSTRAINT UQ_Roles_Name UNIQUE
  );

  INSERT INTO dbo.Roles (Id, Name) VALUES (1, 'user'), (2, 'admin');
END;
GO

IF OBJECT_ID('dbo.Users', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.Users (
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
    FullName NVARCHAR(100) NOT NULL,
    Email VARCHAR(254) NOT NULL,
    PasswordHash CHAR(60) NOT NULL,
    RoleId TINYINT NOT NULL CONSTRAINT DF_Users_RoleId DEFAULT (1),
    IsActive TINYINT NOT NULL CONSTRAINT DF_Users_IsActive DEFAULT (1),
    CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT (SYSUTCDATETIME()),
    UpdatedAt DATETIME2(0) NULL
  );

  CREATE UNIQUE NONCLUSTERED INDEX UQ_Users_Email_Covering
  ON dbo.Users (Email)
  INCLUDE (FullName, PasswordHash, RoleId, IsActive);
END;
GO

IF OBJECT_ID('dbo.Wallets', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.Wallets (
    Id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Wallets PRIMARY KEY,
    UserId INT NOT NULL,
    Balance INT NOT NULL CONSTRAINT DF_Wallets_Balance DEFAULT (0),
    UpdatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_Wallets_UpdatedAt DEFAULT (SYSUTCDATETIME())
  );

  CREATE UNIQUE NONCLUSTERED INDEX UQ_Wallets_UserId
  ON dbo.Wallets (UserId)
  INCLUDE (Balance, UpdatedAt);
END;
GO

IF OBJECT_ID('dbo.WalletTransactions', 'U') IS NULL
BEGIN
  CREATE TABLE dbo.WalletTransactions (
    Id BIGINT IDENTITY(1,1) NOT NULL CONSTRAINT PK_WalletTransactions PRIMARY KEY,
    UserId INT NOT NULL,
    Type TINYINT NOT NULL,
    Amount INT NOT NULL,
    BalanceAfter INT NOT NULL,
    Reason VARCHAR(40) NOT NULL,
    RewardDate DATE NULL,
    CreatedAt DATETIME2(0) NOT NULL CONSTRAINT DF_WalletTransactions_CreatedAt DEFAULT (SYSUTCDATETIME())
  );

  CREATE UNIQUE NONCLUSTERED INDEX UQ_WalletTx_DailyReward
  ON dbo.WalletTransactions (UserId, RewardDate)
  WHERE Reason = 'DAILY_LOGIN_REWARD' AND RewardDate IS NOT NULL;

  CREATE NONCLUSTERED INDEX IX_WalletTx_User_History
  ON dbo.WalletTransactions (UserId, Id DESC)
  INCLUDE (Type, Amount, BalanceAfter, Reason, RewardDate, CreatedAt);
END;
GO

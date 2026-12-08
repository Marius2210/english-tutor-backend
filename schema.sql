IF DB_ID(N'EnglishTutor') IS NULL
    CREATE DATABASE EnglishTutor;
GO

USE EnglishTutor;
GO

CREATE TABLE dbo.Users (
    Id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID(),
    Email NVARCHAR(255) NOT NULL,
    PasswordHash NVARCHAR(255) NOT NULL,
    DisplayName NVARCHAR(100) NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CONSTRAINT PK_Users PRIMARY KEY (Id),
    CONSTRAINT UQ_Users_Email UNIQUE (Email)
);

CREATE TABLE dbo.Conversations (
    Id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID(),
    UserId UNIQUEIDENTIFIER NOT NULL,
    CreatedAt DATETIME2(7) NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt DATETIME2(7) NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Conversations PRIMARY KEY (Id),
    CONSTRAINT FK_Conversations_Users FOREIGN KEY (UserId)
        REFERENCES dbo.Users (Id)
);

CREATE TABLE dbo.Messages (
    Id UNIQUEIDENTIFIER NOT NULL DEFAULT NEWSEQUENTIALID(),
    ConversationId UNIQUEIDENTIFIER NOT NULL,
    Role NVARCHAR(20) NOT NULL,
    Content NVARCHAR(MAX) NOT NULL,
    Correction NVARCHAR(MAX) NULL,
    Feedback NVARCHAR(MAX) NULL,
    CreatedAt DATETIME2(7) NOT NULL DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Messages PRIMARY KEY (Id),
    CONSTRAINT FK_Messages_Conversations FOREIGN KEY (ConversationId)
        REFERENCES dbo.Conversations (Id),
    CONSTRAINT CK_Messages_Role CHECK (Role IN (N'user', N'assistant'))
);

CREATE INDEX IX_Conversations_UserId_UpdatedAt
    ON dbo.Conversations (UserId, UpdatedAt DESC, CreatedAt DESC);

CREATE INDEX IX_Messages_ConversationId_CreatedAt
    ON dbo.Messages (ConversationId, CreatedAt DESC, Id DESC);

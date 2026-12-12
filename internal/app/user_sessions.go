package app

import (
	"context"
	"time"

	"github.com/ultraflame4/inuis/models"
	"gorm.io/gorm"
)

// Deletes all sessions for a given user
func ClearUserSessions(db *gorm.DB, ctx context.Context, userID uint) error {
	_, err := gorm.G[models.UserSession](db).Where("user_id = ?", userID).Delete(ctx)
	return err
}

// Deletes all sessions
func ResetSessions(db *gorm.DB, ctx context.Context) error {
	_, err := gorm.G[models.UserSession](db).Where("1 = 1").Delete(ctx)
	return err
}

// Delete expired sessions
func ExpireSessions(db *gorm.DB, ctx context.Context) error {
	max_age := GetConfig().MaxSessionAge
	now := time.Now()
	min_start := now.Add(-time.Duration(max_age) * time.Second)
	// Any session started before min_start is expired
	_, err := gorm.G[models.UserSession](db).Where("created_at < ?", min_start).Delete(ctx)
	return err
}


/// Returns the:
// 1. client's session token to set.
// 2. User session object.
// 3. any errors
// 
// A session token is 2 things:
// 1. original -> Kept by client
// 2. Token (original hashed) -> Stored in database
// 
// Even if the token is leaked from the database, it is still safe as clients will need the original to use it.
func CreateSession(db *gorm.DB, ctx context.Context, userID uint) (*string, *models.UserSession, error) {
	token, err := RandString(128)
	token_hash := HashToken(token)
	if err != nil {
		return nil, nil, err
	}
	session := models.UserSession{
		UserID: userID,
		Token:  token_hash,
	}
	err = db.Create(&session).Error
	return &token, &session, err
}

func DeleteSession(db *gorm.DB, ctx context.Context, sessionID uint) error {
	session := models.UserSession{
		ID: sessionID,
	}
	err := db.WithContext(ctx).Delete(&session).Error
	return err
}

/**
 * Revokes all of the given user's sessions, deleting them from the database.
 */
func RevokeAllSessions(db *gorm.DB, ctx context.Context, userID uint) error {
	count, err := gorm.G[models.UserSession](db).Where("user_id = ?", userID).Delete(ctx)
	if count == 0 {
		return nil
	}
	return err
}

/**
 * Revokes the session token (and associated session), deleting it from the database.
 */
func RevokeSessionToken(db *gorm.DB, ctx context.Context, sessionToken string) error {
	count, err := gorm.G[models.UserSession](db).Where("token = ?", sessionToken).Delete(ctx)
	if count == 0 {
		return nil
	}
	return err
}

// Returns the session for the given token, or nil if not found.
//
// This will also preload the user associated with the session.
func GetSession(db *gorm.DB, ctx context.Context, sessionToken string) *models.UserSession {
	if len(sessionToken) == 0 {
		return nil
	}
	session, err := gorm.G[models.UserSession](db).
		Preload("User", nil).
		Where("token = ?", sessionToken).First(ctx)
	if err != nil {
		return nil
	}
	return &session
}

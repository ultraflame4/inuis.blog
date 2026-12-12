package app

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"io"
	"regexp"
	"strings"

	"github.com/gin-gonic/gin"
	"github.com/google/uuid"
)

func RandString(nByte int) (string, error) {
	b := make([]byte, nByte)
	if _, err := io.ReadFull(rand.Reader, b); err != nil {
		return "", err
	}
	return base64.RawURLEncoding.EncodeToString(b), nil
}
func HashString(s string) string {
	hashed := sha256.Sum256([]byte(s))
	return hex.EncodeToString(hashed[:])
}
func HashToken(original string) string {
	return "hashed$" + HashString(original + "#lol")
}

func HasCookie(c *gin.Context, key string) bool {
	_, err := c.Cookie(key)
	return err == nil
}
func Slugify(s string) string {
	s = strings.ToLower(s)
	s = regexp.MustCompile(`[^a-z0-9]+`).ReplaceAllString(s, "-")
	return strings.Trim(s, "-")
}

func GenerateHID() string {
	uuid_ := uuid.New()
	return base64.RawURLEncoding.EncodeToString(uuid_[:])
}
func StringOrEmpty(s *string) string {
    if s == nil {
        return ""
    }
    return *s
}